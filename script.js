const currentMonthYear = document.getElementById('currentMonthYear');
const calendarGrid = document.getElementById('calendarGrid');
const selectedDateLabel = document.getElementById('selectedDateLabel');
const eventList = document.getElementById('eventList');
const eventModal = document.getElementById('eventModal');
const closeModal = document.getElementById('closeModal');
const createEventButton = document.getElementById('createEventButton');
const eventForm = document.getElementById('eventForm');
const eventTitle = document.getElementById('eventTitle');
const eventDate = document.getElementById('eventDate');
const eventStart = document.getElementById('eventStart');
const eventEnd = document.getElementById('eventEnd');
const eventTime = document.getElementById('eventTime');
const eventRecurrence = document.getElementById('eventRecurrence');
const eventDescription = document.getElementById('eventDescription');
const deleteEventButton = document.getElementById('deleteEvent');
const timeFields = document.getElementById('timeFields');
const singleTimeField = document.getElementById('singleTimeField');
const recurrenceLabel = document.getElementById('recurrenceLabel');
const cancelEvent = document.getElementById('cancelEvent');
const prevMonthBtn = document.getElementById('prevMonth');
const nextMonthBtn = document.getElementById('nextMonth');
const todayButton = document.getElementById('todayButton');

let currentDate = new Date();
let selectedDate = new Date();
let editingEventId = null;
let events = JSON.parse(localStorage.getItem('calendarEvents') || '[]');

const TYPES = {
  medical: { label: 'Cita médica', className: 'medical', recurrence: ['none'] },
  recurrent: { label: 'Recurrente', className: 'recurrent', recurrence: ['none', 'weekly', 'monthly'] },
  birthday: { label: 'Cumpleaños', className: 'birthday', recurrence: ['yearly'] }
};

function formatDate(date) {
  return date.toISOString().slice(0, 10);
}

function formatReadable(date) {
  return date.toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

function updateMonthHeader() {
  currentMonthYear.textContent = currentDate.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
}

function saveEvents() {
  localStorage.setItem('calendarEvents', JSON.stringify(events));
}

function getEventsForDate(date) {
  const target = new Date(formatDate(date));
  return events.filter(event => {
    const eventDateValue = new Date(event.date);
    if (event.recurrence === 'yearly') {
      return eventDateValue.getDate() === target.getDate() && eventDateValue.getMonth() === target.getMonth();
    }
    if (event.recurrence === 'monthly') {
      return eventDateValue.getDate() === target.getDate();
    }
    if (event.recurrence === 'weekly') {
      return eventDateValue.getDay() === target.getDay() && target >= eventDateValue;
    }
    return eventDateValue.getTime() === target.getTime();
  });
}

function getEventSummary(event) {
  if (event.type === 'birthday') {
    return `${event.title} (cumpleaños)`;
  }
  if (event.type === 'medical') {
    return `${event.title} ${event.start ? `| ${event.start}` : ''}${event.end ? ` - ${event.end}` : ''}`;
  }
  if (event.type === 'recurrent') {
    const recurrenceLabel = event.recurrence === 'weekly' ? 'Semanal' : 'Mensual';
    return `${event.title} | ${event.time || ''} • ${recurrenceLabel}`;
  }
  return event.title;
}

function renderEventsForSelectedDate() {
  selectedDateLabel.textContent = formatReadable(selectedDate);
  const dayEvents = getEventsForDate(selectedDate);
  eventList.innerHTML = dayEvents.length
    ? dayEvents.map(event => `
      <li class="event-item">
        <h3>${event.title}</h3>
        <p>${event.type === 'birthday' ? 'Cumpleaños anual' : event.type === 'medical' ? `Cita médica ${event.start ? `| ${event.start}` : ''}${event.end ? ` - ${event.end}` : ''}` : `Repetición: ${event.recurrence} a las ${event.time || 'sin hora'}`}</p>
        ${event.description ? `<p>${event.description}</p>` : ''}
        <div class="event-actions">
          <button type="button" class="secondary-button edit-event" data-id="${event.id}">Editar</button>
          <button type="button" class="secondary-button danger-button delete-event" data-id="${event.id}">Borrar</button>
        </div>
      </li>`
    ).join('')
    : '<li class="event-item"><p>No hay eventos para esta fecha.</p></li>';

  attachEventActionListeners();
}

function attachEventActionListeners() {
  document.querySelectorAll('.edit-event').forEach(button => {
    button.addEventListener('click', () => {
      const eventId = Number(button.dataset.id);
      const eventData = events.find(item => item.id === eventId);
      if (eventData) openModalForEdit(eventData);
    });
  });

  document.querySelectorAll('.delete-event').forEach(button => {
    button.addEventListener('click', () => {
      const eventId = Number(button.dataset.id);
      events = events.filter(item => item.id !== eventId);
      saveEvents();
      renderCalendar();
    });
  });
}

function renderCalendar() {
  updateMonthHeader();
  calendarGrid.innerHTML = '';
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDayOfMonth = new Date(year, month, 1);
  const lastDayOfMonth = new Date(year, month + 1, 0);
  const startDay = (firstDayOfMonth.getDay() + 6) % 7;
  const totalDays = lastDayOfMonth.getDate();
  const prevMonthDays = startDay;

  for (let offset = 0; offset < prevMonthDays; offset++) {
    const emptyCell = document.createElement('div');
    emptyCell.className = 'day-cell inactive';
    calendarGrid.appendChild(emptyCell);
  }

  for (let day = 1; day <= totalDays; day++) {
    const cellDate = new Date(year, month, day);
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'day-cell';
    if (formatDate(cellDate) === formatDate(new Date())) cell.classList.add('today');

    const dayHeader = document.createElement('div');
    dayHeader.className = 'day-header';
    dayHeader.innerHTML = `<span class="day-number">${day}</span>`;
    cell.appendChild(dayHeader);

    const dayEvents = getEventsForDate(cellDate).slice(0, 2);
    dayEvents.forEach(event => {
      const chip = document.createElement('span');
      chip.className = `event-chip ${event.type}`;
      chip.textContent = event.type === 'birthday' ? `${event.title}` : event.title;
      chip.title = 'Editar evento';
      chip.addEventListener('click', (e) => {
        e.stopPropagation();
        openModalForEdit(event);
        renderEventsForSelectedDate();
      });
      cell.appendChild(chip);
    });

    cell.addEventListener('click', () => {
      selectedDate = cellDate;
      openModalWithDate(cellDate);
      renderEventsForSelectedDate();
    });
    calendarGrid.appendChild(cell);
  }

  renderEventsForSelectedDate();
}

function openModal() {
  eventModal.classList.remove('hidden');
}

function closeModalWindow() {
  eventModal.classList.add('hidden');
}

function openModalWithDate(date) {
  openModal();
  editingEventId = null;
  deleteEventButton.classList.add('hidden');
  eventDate.value = formatDate(date);
  eventTitle.value = '';
  eventStart.value = '';
  eventEnd.value = '';
  eventTime.value = '';
  eventRecurrence.value = 'none';
  eventDescription.value = '';
  updateFormFields();
}

function openModalForEdit(eventData) {
  openModal();
  editingEventId = eventData.id;
  deleteEventButton.classList.remove('hidden');
  eventDate.value = eventData.date;
  eventTitle.value = eventData.title;
  eventStart.value = eventData.start || '';
  eventEnd.value = eventData.end || '';
  eventTime.value = eventData.time || '';
  eventRecurrence.value = eventData.recurrence || 'none';
  eventDescription.value = eventData.description || '';
  updateFormFields();
}

function updateFormFields() {
  const recurrence = eventRecurrence.value;
  timeFields.classList.toggle('hidden', recurrence !== 'none');
  singleTimeField.classList.toggle('hidden', recurrence !== 'weekly' && recurrence !== 'monthly');
  if (recurrence === 'yearly') {
    timeFields.classList.add('hidden');
    singleTimeField.classList.add('hidden');
  }
}

eventRecurrence.addEventListener('change', updateFormFields);
createEventButton.addEventListener('click', () => {
  selectedDate = new Date();
  openModalWithDate(selectedDate);
});
closeModal.addEventListener('click', closeModalWindow);
cancelEvent.addEventListener('click', closeModalWindow);
eventModal.addEventListener('click', (event) => {
  if (event.target === eventModal) closeModalWindow();
});

eventForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const recurrence = eventRecurrence.value;
  const type = recurrence === 'yearly' ? 'birthday' : recurrence === 'weekly' || recurrence === 'monthly' ? 'recurrent' : 'medical';
  const eventData = {
    id: editingEventId || Date.now(),
    type,
    title: eventTitle.value.trim() || 'Evento',
    date: eventDate.value,
    start: type === 'medical' ? eventStart.value : '',
    end: type === 'medical' ? eventEnd.value : '',
    time: type === 'recurrent' ? eventTime.value : '',
    recurrence,
    description: eventDescription.value.trim()
  };

  if (editingEventId) {
    events = events.map(item => item.id === editingEventId ? eventData : item);
  } else {
    events.push(eventData);
  }

  saveEvents();
  closeModalWindow();
  renderCalendar();
});

deleteEventButton.addEventListener('click', () => {
  if (!editingEventId) return;
  events = events.filter(item => item.id !== editingEventId);
  saveEvents();
  closeModalWindow();
  renderCalendar();
});

prevMonthBtn.addEventListener('click', () => {
  currentDate.setMonth(currentDate.getMonth() - 1);
  renderCalendar();
});
nextMonthBtn.addEventListener('click', () => {
  currentDate.setMonth(currentDate.getMonth() + 1);
  renderCalendar();
});

todayButton.addEventListener('click', () => {
  currentDate = new Date();
  selectedDate = new Date();
  renderCalendar();
});

window.addEventListener('load', () => {
  selectedDate = new Date();
  renderCalendar();
  eventDate.value = formatDate(selectedDate);
  updateFormFields();
});
