// Server-side validation for quote requests. Mirrors the rules of the form in index.html.
const SERVICES = [
  'Vuelos',
  'Paquete turístico',
  'Hotel',
  'Crucero',
  'Tour o excursión',
  'Viaje personalizado',
  'Otro',
];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[0-9][0-9 ()-]{5,19}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

// Today's date in Lima, as YYYY-MM-DD, so the rule matches the agency's calendar.
function todayInLima(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(now);
}

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function validateQuote(input) {
  const errors = {};
  const body = input && typeof input === 'object' ? input : {};

  const quote = {
    service: text(body.service),
    name: text(body.name),
    phone: text(body.phone),
    email: text(body.email),
    destination: text(body.destination),
    date: text(body.date),
    travelers: Number(body.travelers),
    message: text(body.message),
  };

  if (!SERVICES.includes(quote.service)) errors.service = 'Selecciona un servicio válido.';
  if (quote.name.length < 2 || quote.name.length > 100) errors.name = 'Ingresa un nombre de 2 a 100 caracteres.';
  if (!PHONE.test(quote.phone)) errors.phone = 'Ingresa un número de WhatsApp válido.';
  if (!EMAIL.test(quote.email) || quote.email.length > 254) errors.email = 'Ingresa un correo electrónico válido.';
  if (quote.destination.length < 2 || quote.destination.length > 100) errors.destination = 'Ingresa un destino de 2 a 100 caracteres.';
  if (!DATE.test(quote.date) || Number.isNaN(Date.parse(quote.date)) || quote.date < todayInLima()) {
    errors.date = 'La fecha debe ser hoy o una fecha futura.';
  }
  if (!Number.isInteger(quote.travelers) || quote.travelers < 1 || quote.travelers > 99) {
    errors.travelers = 'El número de pasajeros debe estar entre 1 y 99.';
  }
  if (quote.message.length > 1000) errors.message = 'El comentario admite hasta 1000 caracteres.';

  return { quote, errors, valid: Object.keys(errors).length === 0 };
}

module.exports = { validateQuote, todayInLima, SERVICES };
