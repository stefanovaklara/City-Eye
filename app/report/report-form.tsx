"use client";

import { useActionState, useEffect, useId, useRef, useState, startTransition, type FormEvent } from "react";
import type { Dictionary } from "@/lib/dictionaries";
import { categoryOrder, type CategoryKey } from "@/lib/reports";
import { createReport } from "./actions";
import { findNearby, type NearbyCandidate } from "@/lib/nearby";
import { lookupAddress, lookupCoordinates } from "./location-actions";
import { limits, photoTypes, type FieldName, type FormErrorCode, type ReportFormState } from "./form-config";
import styles from "./report.module.css";

type FormLabels = Dictionary["form"];

const errorKey: Record<FormErrorCode, keyof FormLabels> = {
  title: "errTitle",
  category: "errCategory",
  location: "errLocation",
  description: "errDescription",
  photoType: "errPhotoType",
  photoSize: "errPhotoSize",
  generic: "errGeneric",
  disabled: "errDisabled",
  tooFast: "errTooFast",
};

const categoryTone: Record<CategoryKey, string> = {
  roads: "coral",
  lighting: "gold",
  waste: "green",
  parks: "green",
  water: "blue",
  other: "gray",
};

const MAX_PHOTO_EDGE = 1600;

/** Downscales large phone photos in the browser so uploads stay fast and under the size limit. */
async function preparePhoto(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_PHOTO_EDGE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas unavailable");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
    if (blob) return new File([blob], `${file.name.replace(/\.[^.]+$/, "") || "photo"}.jpg`, { type: "image/jpeg" });
  } catch {
    // Fall back to the original file; the type and size checks below still apply.
  }
  return file;
}

function validate(values: { title: string; category: string; location: string; description: string }) {
  const errors: Partial<Record<FieldName, FormErrorCode>> = {};
  const len = (value: string) => value.trim().length;
  if (len(values.title) < limits.title[0] || len(values.title) > limits.title[1]) errors.title = "title";
  if (!(categoryOrder as string[]).includes(values.category)) errors.category = "category";
  if (len(values.location) < limits.location[0] || len(values.location) > limits.location[1]) errors.location = "location";
  if (len(values.description) < limits.description[0] || len(values.description) > limits.description[1]) errors.description = "description";
  return errors;
}

export default function ReportForm({ t, categories, locale, nearbyCandidates = [], prefill }: { t: FormLabels; categories: Record<CategoryKey, string>; locale: string; nearbyCandidates?: NearbyCandidate[]; prefill?: { location?: string; category?: string } }) {
  const [state, formAction, isPending] = useActionState<ReportFormState, FormData>(createReport, { status: "idle" });
  const [values, setValues] = useState({ title: "", category: prefill?.category ?? "", location: prefill?.location ?? "", description: "" });
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldName, FormErrorCode>>>({});
  const [formError, setFormError] = useState<FormErrorCode | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [preparingPhoto, setPreparingPhoto] = useState(false);
  const [position, setPosition] = useState<{ latitude: number; longitude: number; accuracy: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [typedPoint, setTypedPoint] = useState<{ address: string; latitude: number; longitude: number } | null>(null);
  // Result of looking up the typed address, so we can say whether it will land on the map.
  const [lookup, setLookup] = useState<{ address: string; state: "checking" | "found" | "missing" } | null>(null);
  const lastLookup = useRef("");
  const fileInput = useRef<HTMLInputElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const id = useId();

  // Show what the server found (validation, permissions, network) and restore what the person typed.
  const [handledState, setHandledState] = useState(state);
  if (state !== handledState) {
    setHandledState(state);
    if (state.status === "error") {
      setFieldErrors(state.fieldErrors ?? {});
      setFormError(state.formError ?? (state.fieldErrors ? null : "generic"));
      if (state.values) setValues(state.values);
    }
  }

  useEffect(() => {
    if (state.status === "error") summaryRef.current?.focus();
  }, [state]);

  // Remember when the form was opened; submissions within a few seconds are treated as bots.
  const startedAt = useRef(0);
  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  // Look up the typed address once the person leaves the field, to spot similar reports close by.
  async function locateTypedAddress() {
    const address = values.location.trim();
    if (position || address.length < 5 || address === lastLookup.current) return;
    lastLookup.current = address;
    setLookup({ address, state: "checking" });
    const found = await lookupCoordinates(address).catch(() => null);
    setTypedPoint(found ? { address, ...found } : null);
    setLookup((current) => (current?.address === address ? { address, state: found ? "found" : "missing" } : current));
  }

  const typedMatch = typedPoint && typedPoint.address === values.location.trim() ? typedPoint : null;
  const nearbyPoint = position ?? typedMatch;
  const lookupState = !position && lookup && lookup.address === values.location.trim() ? lookup.state : null;
  const nearby = findNearby(nearbyPoint, values.category, nearbyCandidates);

  function update(field: keyof typeof values, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    if (fieldErrors[field]) setFieldErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function choosePhoto(file: File | undefined) {
    if (!file) return;
    setFieldErrors((current) => ({ ...current, photo: undefined }));
    setPreparingPhoto(true);
    const prepared = await preparePhoto(file);
    setPreparingPhoto(false);

    if (!(prepared.type in photoTypes)) {
      setFieldErrors((current) => ({ ...current, photo: "photoType" }));
      return;
    }
    if (prepared.size > limits.photoBytes) {
      setFieldErrors((current) => ({ ...current, photo: "photoSize" }));
      return;
    }
    setPhoto(prepared);
    setPreview(URL.createObjectURL(prepared));
  }

  function shareLocation() {
    if (!("geolocation" in navigator)) {
      setLocationError(t.errLocationUnavailable);
      return;
    }
    setLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const found = { latitude: coords.latitude, longitude: coords.longitude, accuracy: Math.round(coords.accuracy) };
        setPosition(found);
        setLocating(false);
        if (!values.location.trim()) {
          const address = await lookupAddress(found.latitude, found.longitude, locale).catch(() => null);
          if (address) setValues((current) => (current.location.trim() ? current : { ...current, location: address }));
        }
      },
      (error) => {
        setLocating(false);
        setLocationError(error.code === error.PERMISSION_DENIED ? t.errLocationDenied : t.errLocationUnavailable);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  }

  function removePhoto() {
    setPhoto(null);
    setPreview(null);
    if (fileInput.current) fileInput.current.value = "";
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending || preparingPhoto) return;

    const errors = validate(values);
    setFieldErrors(errors);
    setFormError(null);
    if (Object.keys(errors).length > 0) {
      const first = (["title", "category", "location", "description"] as const).find((field) => errors[field]);
      const target = first === "category"
        ? event.currentTarget.querySelector<HTMLInputElement>('input[name="category"]')
        : event.currentTarget.querySelector<HTMLElement>(`[name="${first}"]`);
      target?.focus();
      return;
    }

    const data = new FormData();
    data.set("title", values.title);
    data.set("category", values.category);
    data.set("location", values.location);
    data.set("description", values.description);
    if (startedAt.current) data.set("startedAt", String(startedAt.current));
    const point = position ?? typedMatch;
    if (point) {
      data.set("latitude", String(point.latitude));
      data.set("longitude", String(point.longitude));
    }
    data.set("website", (event.currentTarget.elements.namedItem("website") as HTMLInputElement | null)?.value ?? "");
    if (photo) data.set("photo", photo);
    startTransition(() => formAction(data));
  }

  const message = (code: FormErrorCode | undefined | null) => (code ? t[errorKey[code]] : null);
  const describedBy = (field: string, hint = true) => [hint ? `${id}-${field}-hint` : null, fieldErrors[field as FieldName] ? `${id}-${field}-error` : null].filter(Boolean).join(" ") || undefined;
  const hasFieldErrors = Object.values(fieldErrors).some(Boolean);
  const summary = formError ? message(formError) : hasFieldErrors && state.status === "error" ? t.errSummary : null;

  return (
    <form className={styles.form} action={formAction} onSubmit={submit} noValidate>
      <div ref={summaryRef} tabIndex={-1} className={styles.summary} role="alert" hidden={!summary}>
        <span aria-hidden="true">!</span>
        <p>{summary}</p>
      </div>

      <div className={styles.field} data-invalid={Boolean(fieldErrors.title) || undefined}>
        <label htmlFor={`${id}-title`}>{t.titleLabel}</label>
        <p className={styles.hint} id={`${id}-title-hint`}>{t.titleHint}</p>
        <input
          id={`${id}-title`}
          name="title"
          value={values.title}
          onChange={(event) => update("title", event.target.value)}
          placeholder={t.titlePlaceholder}
          maxLength={limits.title[1]}
          required
          autoComplete="off"
          aria-invalid={Boolean(fieldErrors.title) || undefined}
          aria-describedby={describedBy("title")}
        />
        {fieldErrors.title && <p className={styles.error} id={`${id}-title-error`}>{message(fieldErrors.title)}</p>}
      </div>

      <fieldset className={styles.field} data-invalid={Boolean(fieldErrors.category) || undefined} aria-describedby={fieldErrors.category ? `${id}-category-error` : undefined}>
        <legend>{t.categoryLabel}</legend>
        <div className={styles.categories}>
          {categoryOrder.map((key) => (
            <label className={styles.categoryOption} data-tone={categoryTone[key]} key={key}>
              <input
                type="radio"
                name="category"
                value={key}
                checked={values.category === key}
                onChange={() => update("category", key)}
                required
              />
              <span><i aria-hidden="true" />{categories[key]}</span>
            </label>
          ))}
        </div>
        {fieldErrors.category && <p className={styles.error} id={`${id}-category-error`}>{message(fieldErrors.category)}</p>}
      </fieldset>

      <div className={styles.field} data-invalid={Boolean(fieldErrors.location) || undefined}>
        <label htmlFor={`${id}-location`}>{t.locationLabel}</label>
        <p className={styles.hint} id={`${id}-location-hint`}>{t.locationHint}</p>
        <div className={styles.inputWithIcon}>
          <span aria-hidden="true">⌖</span>
          <input
            id={`${id}-location`}
            name="location"
            value={values.location}
            onChange={(event) => update("location", event.target.value)}
            onBlur={locateTypedAddress}
            placeholder={t.locationPlaceholder}
            maxLength={limits.location[1]}
            required
            autoComplete="street-address"
            aria-invalid={Boolean(fieldErrors.location) || undefined}
            aria-describedby={describedBy("location")}
          />
        </div>
        <div className={styles.locationRow}>
          {position ? (
            <p className={styles.locationOk} role="status">
              <span aria-hidden="true">●</span>
              {t.located.replace("{meters}", String(position.accuracy))}
              <button type="button" className={styles.textButton} onClick={() => setPosition(null)}>{t.removeLocation}</button>
            </p>
          ) : (
            <button type="button" className={styles.locationButton} onClick={shareLocation} disabled={locating} aria-busy={locating || undefined}>
              <span aria-hidden="true">◎</span> {locating ? t.locating : t.useLocation}
            </button>
          )}
          {locationError && <p className={styles.locationError} role="alert">{locationError}</p>}
        </div>
        {lookupState === "checking" && <p className={styles.lookupNote} role="status">{t.locationChecking}</p>}
        {lookupState === "found" && <p className={styles.lookupFound} role="status"><span aria-hidden="true">✓</span> {t.locationFound}</p>}
        {lookupState === "missing" && <p className={styles.lookupMissing} role="status">{t.locationNotFound}</p>}
        {fieldErrors.location && <p className={styles.error} id={`${id}-location-error`}>{message(fieldErrors.location)}</p>}
        {nearby.length > 0 && (
          <div className={styles.nearby} role="status">
            <strong>{t.nearbyTitle}</strong>
            <p>{t.nearbyText}</p>
            <ul>
              {nearby.map((item) => (
                <li key={item.id}>
                  <a href={`/reports/${encodeURIComponent(item.id)}`} target="_blank" rel="noopener">
                    <span className={styles.nearbyName}>{item.title}</span>
                    <span className={styles.nearbyMeta}>
                      {t.nearbyDistance.replace("{meters}", String(Math.max(10, Math.round(item.meters / 10) * 10)))}
                      {item.location ? ` · ${item.location}` : ""}
                      {item.supportCount > 0 ? ` · ✋ ${item.supportCount}` : ""}
                    </span>
                    <span className={styles.nearbyCta}>{t.nearbyOpen} ↗</span>
                  </a>
                </li>
              ))}
            </ul>
            <small>{t.nearbyDifferent}</small>
          </div>
        )}
      </div>

      <div className={styles.field} data-invalid={Boolean(fieldErrors.description) || undefined}>
        <div className={styles.labelRow}>
          <label htmlFor={`${id}-description`}>{t.descriptionLabel}</label>
          <span className={styles.counter} data-low={values.description.trim().length < limits.description[0] || undefined}>
            {values.description.trim().length}/{limits.description[1]}
          </span>
        </div>
        <p className={styles.hint} id={`${id}-description-hint`}>{t.descriptionHint}</p>
        <textarea
          id={`${id}-description`}
          name="description"
          value={values.description}
          onChange={(event) => update("description", event.target.value)}
          placeholder={t.descriptionPlaceholder}
          maxLength={limits.description[1]}
          rows={6}
          required
          aria-invalid={Boolean(fieldErrors.description) || undefined}
          aria-describedby={describedBy("description")}
        />
        {fieldErrors.description && <p className={styles.error} id={`${id}-description-error`}>{message(fieldErrors.description)}</p>}
      </div>

      <div className={styles.field} data-invalid={Boolean(fieldErrors.photo) || undefined}>
        <div className={styles.labelRow}>
          <label htmlFor={`${id}-photo`}>{t.photoLabel}</label>
          <span className={styles.optional}>{t.optional}</span>
        </div>
        <p className={styles.hint} id={`${id}-photo-hint`}>{t.photoHint}</p>
        <input
          ref={fileInput}
          className={styles.fileInput}
          id={`${id}-photo`}
          name="photo"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
          onChange={(event) => choosePhoto(event.target.files?.[0])}
          aria-describedby={describedBy("photo")}
        />
        {preview ? (
          <div className={styles.photoPreview}>
            {/* eslint-disable-next-line @next/next/no-img-element -- local object URL preview */}
            <img src={preview} alt={t.photoPreviewAlt} />
            <div className={styles.photoActions}>
              <label htmlFor={`${id}-photo`} className={styles.secondaryButton}>{t.photoChange}</label>
              <button type="button" className={styles.textButton} onClick={removePhoto}>{t.photoRemove}</button>
            </div>
          </div>
        ) : (
          <label htmlFor={`${id}-photo`} className={styles.dropzone} data-busy={preparingPhoto || undefined}>
            <span className={styles.dropIcon} aria-hidden="true">＋</span>
            <span>{preparingPhoto ? t.photoPreparing : t.photoChoose}</span>
          </label>
        )}
        {fieldErrors.photo && <p className={styles.error} id={`${id}-photo-error`}>{message(fieldErrors.photo)}</p>}
      </div>

      <div className={styles.honeypot} aria-hidden="true">
        <label>
          Website
          <input name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      <div className={styles.submitRow}>
        <div className={styles.privacy}>
          <span aria-hidden="true">◎</span>
          <p>
            {t.privacy} {t.agree} <a href="/privacy" target="_blank" rel="noopener">{t.agreeLink}</a>.
          </p>
        </div>
        <button className={styles.submit} type="submit" disabled={isPending || preparingPhoto} aria-busy={isPending || undefined}>
          {isPending ? t.submitting : t.submit} <span aria-hidden="true">↗</span>
        </button>
      </div>
    </form>
  );
}
