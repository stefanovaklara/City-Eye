/** Public contact address for privacy and removal requests. Set NEXT_PUBLIC_CONTACT_EMAIL (e.g. on Vercel) once the CityEye mailbox exists. */
export const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || null;
