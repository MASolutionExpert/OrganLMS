// SPDX-FileCopyrightText: 2026 OrganLMS
// SPDX-License-Identifier: Apache-2.0

/**
 * Direction rules for form fields in the Persian (right-to-left) UI.
 *
 * Persian text is read from right to left, but a few field values are always
 * Latin: email addresses, passwords, phone numbers, URLs and numbers. Typing
 * them in a right-to-left field puts the caret at the wrong end and shows the
 * value in the wrong order, so the user can type a wrong password or email.
 *
 * The rule used in this app (the same one Iranian web apps use):
 *  - fields with a Latin-only value type are left-to-right and left-aligned;
 *  - free-text fields are right-to-left and right-aligned, but use
 *    `unicode-bidi: plaintext`, so a Latin word inside Persian text keeps its
 *    own order.
 */

/** Input types whose value is always written from left to right. */
export const LTR_INPUT_TYPES: ReadonlySet<string> = new Set([
  'email',
  'password',
  'tel',
  'url',
  'number',
  'date',
  'datetime-local',
  'time',
  'month',
  'week',
  'color',
])

export type FieldDirection = 'rtl' | 'ltr'

/** The direction a field with this input type must use. */
export function getFieldDirection(type?: string): FieldDirection {
  return type && LTR_INPUT_TYPES.has(type.toLowerCase()) ? 'ltr' : 'rtl'
}

/** The text alignment that matches a field direction. */
export function getFieldTextAlign(direction: FieldDirection): 'left' | 'right' {
  return direction === 'ltr' ? 'left' : 'right'
}
