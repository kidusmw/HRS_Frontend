import { describe, expect, it } from 'vitest'
import { reservationGuestContact } from './reservationGuestContact'

const user = { id: 1, name: 'Account Name', email: 'guest_test@walkin.local' }

describe('reservationGuestContact', () => {
  it('uses the booking snapshot rather than a walk-in account identity', () => {
    expect(reservationGuestContact({
      is_walk_in: true, guest_name: 'Guest Name', guest_email: 'guest@example.test', user,
    })).toEqual({ name: 'Guest Name', email: 'guest@example.test' })
  })

  it('does not expose a synthetic account email when contact email is absent', () => {
    expect(reservationGuestContact({
      is_walk_in: true, guest_email: null, user,
    })).toEqual({ name: 'Account Name', email: '' })
  })

  it('preserves the existing account display for online bookings', () => {
    expect(reservationGuestContact({
      is_walk_in: false, guest_name: 'Snapshot', guest_email: 'snapshot@example.test',
      user: { ...user, email: 'account@example.test' },
    })).toEqual({ name: 'Account Name', email: 'account@example.test' })
  })

  it('handles missing guest details without showing an invented email', () => {
    expect(reservationGuestContact({ is_walk_in: true }))
      .toEqual({ name: 'Guest', email: '' })
  })
})
