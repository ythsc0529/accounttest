// DOM Elements
const serviceListEl = document.getElementById('service-list');
const accountsGridEl = document.getElementById('accounts-grid');
const currentServiceNameEl = document.getElementById('current-service-name');
const accountCountEl = document.getElementById('account-count');
const searchInput = document.getElementById('search-input');

// Modals
const modalOverlay = document.getElementById('modal-overlay');
const serviceModal = document.getElementById('service-modal');
const accountModal = document.getElementById('account-modal');
const toastEl = document.getElementById('toast');

// Buttons
const addServiceBtn = document.getElementById('add-service-btn');
const addAccountBtn = document.getElementById('add-account-btn');
const saveServiceBtn = document.getElementById('save-service-btn');
const saveAccountBtn = document.getElementById('save-account-btn');
const closeModalBtns = document.querySelectorAll('.close-modal');
const togglePasswordBtn = document.getElementById('toggle-password');

// State
let data = {
    services: [
        { id: 'riot', name: 'Riot Games' },
        { id: 'microsoft', name: 'Microsoft' },
        { id: 'steam', name: 'Steam' }
    ],
    accounts: {
        'riot': [],
        'microsoft': [],
        'steam': []
    }
};

let currentServiceId = 'riot';
let editingAccountId = null;

// Initialization
function init() {
    loadData();
    renderServices();
    selectService(currentServiceId);
    setupEventListeners();
}

// Local Storage
function loadData() {
    const storedData = localStorage.getItem('accountVaultData');
    if (storedData) {
        data = JSON.parse(storedData);
        // Ensure default accounts structure exists for all services
        data.services.forEach(s => {
            if (!data.accounts[s.id]) {
                data.accounts[s.id] = [];
            }
        });
    } else {
        saveData(); // Save defaults
    }
}

function saveData() {
    localStorage.setItem('accountVaultData', JSON.stringify(data));
    renderServices(); // update counts/ui
    renderAccounts();
}

// Rendering
function renderServices() {
    serviceListEl.innerHTML = '';
    data.services.forEach(service => {
        const li = document.createElement('li');
        li.className = `service-item ${service.id === currentServiceId ? 'active' : ''}`;
        li.onclick = () => selectService(service.id);
        
        const count = data.accounts[service.id]?.length || 0;
        
        li.innerHTML = `
            <span>
                <i class="fa-solid fa-server" style="margin-right: 8px;"></i>${service.name}
            </span>
            <div style="display: flex; align-items: center; gap: 10px;">
                <span style="font-size: 0.8rem; opacity: 0.7;">${count}</span>
                ${!['riot', 'microsoft', 'steam'].includes(service.id) ? 
                    `<i class="fa-solid fa-trash delete-service" onclick="deleteService(event, '${service.id}')"></i>` : ''}
            </div>
        `;
        serviceListEl.appendChild(li);
    });
}

function selectService(id) {
    if (!data.services.find(s => s.id === id)) {
        id = data.services[0].id;
    }
    currentServiceId = id;
    renderServices();
    renderAccounts();
    
    const service = data.services.find(s => s.id === id);
    currentServiceNameEl.textContent = service.name;
    const count = data.accounts[id]?.length || 0;
    accountCountEl.textContent = `${count} 帳號`;
}

function renderAccounts() {
    accountsGridEl.innerHTML = '';
    const accounts = data.accounts[currentServiceId] || [];
    const filter = searchInput.value.toLowerCase();
    
    // Filter
    const filteredAccounts = accounts.filter(acc => 
        acc.name.toLowerCase().includes(filter) || 
        acc.username.toLowerCase().includes(filter)
    );

    if (filteredAccounts.length === 0) {
        if (accounts.length === 0) {
             accountsGridEl.innerHTML = `
                <div class="empty-state">
                    <i class="fa-solid fa-folder-open"></i>
                    <p>尚無帳號，請點擊上方按鈕新增</p>
                </div>
            `;
        } else {
             accountsGridEl.innerHTML = `
                <div class="empty-state">
                    <i class="fa-solid fa-magnifying-glass"></i>
                    <p>找不到符合的帳號</p>
                </div>
            `;
        }
        return;
    }

    filteredAccounts.forEach(acc => {
        const card = document.createElement('div');
        card.className = 'account-card';
        card.innerHTML = `
            <div class="card-header">
                <div class="card-icon">
                    <i class="fa-solid fa-user-shield"></i>
                </div>
                <div class="card-actions">
                    <button class="icon-btn" onclick="editAccount('${acc.id}')" title="編輯">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button class="icon-btn" onclick="deleteAccount('${acc.id}')" title="刪除" style="color: var(--danger-color)">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            </div>
            <div class="card-title">${escapeHtml(acc.name)}</div>
            
            <div class="credential-row">
                <span class="credential-label">帳號</span>
                <div class="credential-value-box">
                    <span class="credential-value">${escapeHtml(acc.username)}</span>
                    <button class="copy-btn" onclick="copyToClipboard('${escapeJs(acc.username)}', '帳號')">
                        <i class="fa-regular fa-copy"></i>
                    </button>
                </div>
            </div>
            
            <div class="credential-row">
                <span class="credential-label">密碼</span>
                <div class="credential-value-box">
                    <span class="credential-value">••••••••</span>
                    <button class="copy-btn" onclick="copyToClipboard('${escapeJs(acc.password)}', '密碼')">
                        <i class="fa-regular fa-copy"></i>
                    </button>
                </div>
            </div>
        `;
        accountsGridEl.appendChild(card);
    });
}

// Actions
function addNewService() {
    const name = document.getElementById('new-service-name').value.trim();
    if (!name) return;

    const id = 'svc_' + Date.now();
    data.services.push({ id, name });
    data.accounts[id] = [];
    
    saveData();
    selectService(id);
    closeAllModals();
    document.getElementById('new-service-name').value = '';
}

function deleteService(e, id) {
    e.stopPropagation();
    if (confirm('確定要刪除此服務及其所有帳號嗎？')) {
        data.services = data.services.filter(s => s.id !== id);
        delete data.accounts[id];
        if (currentServiceId === id) {
            currentServiceId = data.services[0].id;
        }
        saveData();
        selectService(currentServiceId);
    }
}

function saveAccount() {
    const name = document.getElementById('acc-name').value.trim();
    const username = document.getElementById('acc-username').value.trim();
    const password = document.getElementById('acc-password').value.trim();
    const editId = document.getElementById('account-id-hidden').value;

    if (!name || !username || !password) {
        alert('請填寫所有欄位');
        return;
    }

    if (editId) {
        // Update existing
        const accIndex = data.accounts[currentServiceId].findIndex(a => a.id === editId);
        if (accIndex > -1) {
            data.accounts[currentServiceId][accIndex] = { id: editId, name, username, password };
        }
    } else {
        // Create new
        const newAcc = {
            id: 'acc_' + Date.now(),
            name,
            username,
            password
        };
        data.accounts[currentServiceId].push(newAcc);
    }

    saveData();
    selectService(currentServiceId); // Refresh UI
    closeAllModals();
}

function deleteAccount(id) {
    if (confirm('確定要刪除此帳號嗎？')) {
        data.accounts[currentServiceId] = data.accounts[currentServiceId].filter(a => a.id !== id);
        saveData();
        selectService(currentServiceId);
    }
}

function editAccount(id) {
    editingAccountId = id;
    const acc = data.accounts[currentServiceId].find(a => a.id === id);
    if (!acc) return;

    document.getElementById('account-id-hidden').value = acc.id;
    document.getElementById('acc-name').value = acc.name;
    document.getElementById('acc-username').value = acc.username;
    document.getElementById('acc-password').value = acc.password;
    
    openModal(accountModal);
}

window.deleteService = deleteService; // Expose to global for onclick
window.editAccount = editAccount;
window.deleteAccount = deleteAccount;
window.copyToClipboard = copyToClipboard;

// Helpers
function copyToClipboard(text, type) {
    navigator.clipboard.writeText(text).then(() => {
        showToast(`已複製 ${type}`);
    });
}

function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    setTimeout(() => {
        toastEl.classList.add('hidden');
    }, 2000);
}

function escapeHtml(text) {
    if (!text) return '';
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function escapeJs(text) {
    if (!text) return '';
    return text.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

// Modal Handling
function openModal(modal) {
    modalOverlay.classList.remove('hidden');
    modal.classList.remove('hidden');
}

function closeAllModals() {
    modalOverlay.classList.add('hidden');
    serviceModal.classList.add('hidden');
    accountModal.classList.add('hidden');
    
    // Reset forms
    document.getElementById('new-service-name').value = '';
    document.getElementById('account-id-hidden').value = '';
    document.getElementById('acc-name').value = '';
    document.getElementById('acc-username').value = '';
    document.getElementById('acc-password').value = '';
    editingAccountId = null;
}

// Event Listeners
function setupEventListeners() {
    addServiceBtn.addEventListener('click', () => openModal(serviceModal));
    addAccountBtn.addEventListener('click', () => {
        // Reset form first
        document.getElementById('account-id-hidden').value = '';
        document.getElementById('acc-name').value = '';
        document.getElementById('acc-username').value = '';
        document.getElementById('acc-password').value = '';
        openModal(accountModal);
    });
    
    saveServiceBtn.addEventListener('click', addNewService);
    saveAccountBtn.addEventListener('click', saveAccount);

    closeModalBtns.forEach(btn => btn.addEventListener('click', closeAllModals));
    modalOverlay.addEventListener('click', (e) => {
        if (e.target === modalOverlay) closeAllModals();
    });

    searchInput.addEventListener('input', renderAccounts);

    togglePasswordBtn.addEventListener('click', () => {
        const input = document.getElementById('acc-password');
        const icon = togglePasswordBtn.querySelector('i');
        if (input.type === 'password') {
            input.type = 'text';
            icon.classList.remove('fa-eye');
            icon.classList.add('fa-eye-slash');
        } else {
            input.type = 'password';
            icon.classList.remove('fa-eye-slash');
            icon.classList.add('fa-eye');
        }
    });
}

// Start
init();
