import { BookingWidget } from './BookingWidget';

if (!customElements.get('mpxappointment-booking')) {
  customElements.define('mpxappointment-booking', BookingWidget);
}
