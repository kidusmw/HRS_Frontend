import type { ReceptionistReservation } from '../api/receptionistApi'

type GuestContact = Pick<ReceptionistReservation, 'is_walk_in' | 'guest_name' | 'guest_email' | 'user'>

export function reservationGuestContact(reservation: GuestContact) {
  if (reservation.is_walk_in) {
    return {
      name: reservation.guest_name || reservation.user?.name || 'Guest',
      // Walk-in account email is not the guest's contact address.
      email: reservation.guest_email || '',
    }
  }

  return {
    name: reservation.user?.name || 'Guest',
    email: reservation.user?.email || '',
  }
}
