/** Fixed reminder texts. No variables, no health words, ever. Bump SMS_COPY_VERSION on any wording change. */
export const SMS_COPY_VERSION = 'sms-2026-12-05-v1';
export const APP_LINK = 'https://app.my4mlife.com';
const STOP = 'Reply STOP to opt out.';

export const composeDaily = (): string => `My4MLife: Your daily check-in is waiting. ${APP_LINK} ${STOP}`;
export const composeQuarterly = (): string => `My4MLife: Time for your quarterly check-in. ${APP_LINK} ${STOP}`;
