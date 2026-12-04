const API = '/api/events';
const form = document.querySelector('#eventForm');
const titleInput = document.querySelector('#title');
const locationInput = document.querySelector('#location');
const eventList = document.querySelector('#eventList');
const statusBox = document.querySelector('#status');
const countBox = document.querySelector('#eventCount');
const statsList = document.querySelector('#locationStats');
const saveButton = document.querySelector('#saveButton');
const cancelButton = document.querySelector('#cancelButton');
let editingId = null;

function showStatus(message, isError = false) {
    statusBox.textContent = message;
    statusBox.style.color = isError ? '#ff8585' : '#d6b45b';
}

async function request(url, options = {}) {
    const response = await fetch(url, options);
    if (!response.ok) {
        let message = `Request failed: HTTP ${response.status}`;
        try {
            const body = await response.json();
            if (body.message) message = body.message;
        } catch (_) { /* response may have no JSON body */ }
        throw new Error(message);
    }
    if (response.status === 204) return null;
    return response.json();
}

async function loadEvents() {
    try {
        const events = await request(API);
        renderEvents(events);
        renderStats(events);
        countBox.textContent = events.length;
    } catch (error) {
        eventList.textContent = 'Could not load events. Check whether the backend is running.';
        showStatus(error.message, true);
    }
}

function renderEvents(events) {
    eventList.replaceChildren();
    if (events.length === 0) {
        const empty = document.createElement('p');
        empty.textContent = 'No events yet. Add your first event using the form.';
        eventList.append(empty);
        return;
    }

    events.forEach(event => {
        const card = document.createElement('article');
        card.className = 'event';
        const info = document.createElement('div');
        const heading = document.createElement('h3');
        heading.textContent = event.title;
        const location = document.createElement('p');
        location.textContent = `${event.location} • ID: ${event.id}`;
        info.append(heading, location);

        const buttons = document.createElement('div');
        buttons.className = 'event-buttons';
        const edit = document.createElement('button');
        edit.textContent = 'Edit';
        edit.addEventListener('click', () => startEdit(event));
        const remove = document.createElement('button');
        remove.textContent = 'Delete';
        remove.className = 'danger';
        remove.addEventListener('click', () => deleteEvent(event.id));
        buttons.append(edit, remove);
        card.append(info, buttons);
        eventList.append(card);
    });
}

function renderStats(events) {
    statsList.replaceChildren();
    const counts = {};
    events.forEach(event => {
        counts[event.location] = (counts[event.location] || 0) + 1;
    });
    Object.entries(counts).sort((a, b) => a[0].localeCompare(b[0])).forEach(([location, count]) => {
        const item = document.createElement('li');
        item.textContent = `${location}: ${count}`;
        statsList.append(item);
    });
    if (events.length === 0) {
        const item = document.createElement('li');
        item.textContent = 'No location data yet.';
        statsList.append(item);
    }
}

form.addEventListener('submit', async event => {
    event.preventDefault();
    const title = titleInput.value.trim();
    const location = locationInput.value.trim();
    if (!title || !location) {
        showStatus('Please enter both title and location.', true);
        return;
    }

    const isEditing = editingId !== null;
    const url = isEditing ? `${API}/${editingId}` : API;
    const method = isEditing ? 'PUT' : 'POST';
    try {
        await request(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title, location })
        });
        showStatus(isEditing ? 'Event updated successfully.' : 'Event created successfully.');
        resetForm();
        await loadEvents();
    } catch (error) {
        showStatus(error.message, true);
    }
});

function startEdit(event) {
    editingId = event.id;
    titleInput.value = event.title;
    locationInput.value = event.location;
    saveButton.textContent = 'Save changes';
    cancelButton.hidden = false;
    document.querySelector('#formTitle').textContent = `Edit event #${event.id}`;
    titleInput.focus();
}

function resetForm() {
    editingId = null;
    form.reset();
    saveButton.textContent = 'Add event';
    cancelButton.hidden = true;
    document.querySelector('#formTitle').textContent = 'Add an event';
}

cancelButton.addEventListener('click', resetForm);

async function deleteEvent(id) {
    if (!confirm(`Delete event #${id}?`)) return;
    try {
        await request(`${API}/${id}`, { method: 'DELETE' });
        showStatus('Event deleted successfully.');
        if (editingId === id) resetForm();
        await loadEvents();
    } catch (error) {
        showStatus(error.message, true);
    }
}

document.querySelector('#refreshButton').addEventListener('click', loadEvents);
loadEvents();
