const form = document.getElementById('lookupForm');
const input = document.getElementById('ipInput');
const lookupButton = document.getElementById('lookupButton');
const myIpButton = document.getElementById('myIpButton');
const exampleButton = document.getElementById('exampleButton');
const result = document.getElementById('result');
const themeButton = document.getElementById('themeButton');

const examples = ['8.8.8.8', '1.1.1.1', '9.9.9.9', '208.67.222.222'];

function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    themeButton.textContent = theme === 'dark' ? 'Light' : 'Dark';
    themeButton.setAttribute('aria-label', `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`);
}

const savedTheme = localStorage.getItem('ip-lookup-theme');
applyTheme(savedTheme || 'light');

themeButton.addEventListener('click', () => {
    const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('ip-lookup-theme', theme);
    applyTheme(theme);
});

function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function isIPv4(value) {
    const parts = value.split('.');
    return parts.length === 4 && parts.every((part) =>
        /^\d+$/.test(part) && Number(part) >= 0 && Number(part) <= 255
    );
}

function showError(message) {
    result.className = 'result visible';
    result.innerHTML = `<div class="error">${escapeHtml(message)}</div>`;
}

function showLoading() {
    result.className = 'result visible';
    result.innerHTML = '<div class="result-card">Looking up address…</div>';
}

function displayResult(data) {
    const location = [data.city, data.country].filter(Boolean).join(', ') || 'Unknown location';
    result.className = 'result visible';
    result.innerHTML = `
        <div class="result-card">
            <div class="result-header">
                <div>
                    <div class="result-ip">${escapeHtml(data.ip)}</div>
                    <div class="result-location">${escapeHtml(location)}</div>
                </div>
                <div class="result-actions">
                    <button type="button" data-copy="${escapeHtml(data.ip)}">Copy</button>
                    <button type="button" data-download>JSON</button>
                </div>
            </div>
            <div class="grid">
                ${field('Country', data.country)}
                ${field('City', data.city)}
                ${field('Coordinates', `${data.latitude ?? '–'}, ${data.longitude ?? '–'}`, true)}
                ${field('ASN', data.asn, true)}
                ${field('Organization', data.asn_org)}
                ${field('Network', data.network, true)}
            </div>
        </div>
    `;

    result.querySelector('[data-copy]').addEventListener('click', async (event) => {
        const button = event.currentTarget;
        try {
            await navigator.clipboard.writeText(button.dataset.copy);
            button.textContent = 'Copied';
        } catch {
            button.textContent = 'Copy failed';
        }
    });

    result.querySelector('[data-download]').addEventListener('click', () => {
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `ip-${data.ip}.json`;
        link.click();
        URL.revokeObjectURL(url);
    });
}

function field(label, value, mono = false) {
    return `
        <div class="field">
            <div class="field-label">${escapeHtml(label)}</div>
            <div class="field-value${mono ? ' mono' : ''}">${escapeHtml(value ?? 'Unknown')}</div>
        </div>
    `;
}

async function lookup(ip) {
    if (!isIPv4(ip)) {
        showError('Enter a valid IPv4 address');
        return;
    }

    lookupButton.disabled = true;
    lookupButton.textContent = 'Searching…';
    showLoading();

    try {
        const response = await fetch(`/api/lookup?ip=${encodeURIComponent(ip)}`);
        const data = await response.json();
        if (!response.ok) {
            showError(data.error || 'Lookup failed');
            return;
        }
        displayResult(data);
    } catch {
        showError('Request failed');
    } finally {
        lookupButton.disabled = false;
        lookupButton.textContent = 'Search';
    }
}

form.addEventListener('submit', (event) => {
    event.preventDefault();
    lookup(input.value.trim());
});

myIpButton.addEventListener('click', async () => {
    myIpButton.disabled = true;
    myIpButton.textContent = 'Finding…';

    try {
        const response = await fetch('https://api.ipify.org?format=json');
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!isIPv4(data.ip)) throw new Error();
        input.value = data.ip;
        await lookup(data.ip);
    } catch {
        try {
            const response = await fetch('/api/my-ip');
            const data = await response.json();
            if (!response.ok || !isIPv4(data.ip)) throw new Error();
            input.value = data.ip;
            await lookup(data.ip);
        } catch {
            showError('Could not determine your IP address');
        }
    } finally {
        myIpButton.disabled = false;
        myIpButton.textContent = 'Use my IP';
    }
});

exampleButton.addEventListener('click', () => {
    const ip = examples[Math.floor(Math.random() * examples.length)];
    input.value = ip;
    lookup(ip);
});

document.addEventListener('keydown', (event) => {
    if (event.key === '/' && document.activeElement !== input) {
        event.preventDefault();
        input.focus();
    }
    if (event.key === 'Escape' && document.activeElement === input) {
        input.value = '';
        input.blur();
    }
});
