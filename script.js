// КОНФИГУРАЦИЯ
const CONFIG = {
    pricePerMeter: 100,
    mapCenter: [55.7558, 37.6173], // Москва
    zoom: 12,
    maxMeters: 10000,
    diceMultiplier: 2
};

// СОСТОЯНИЕ ПРИЛОЖЕНИЯ
let state = {
    balance: 0,
    totalMeters: 0,
    diceMode: false,
    territories: [],
    donateQueue: [],
    topDonaters: []
};

// ЗАГРУЗКА СОСТОЯНИЯ ИЗ LOCALSTORAGE
function loadState() {
    const saved = localStorage.getItem('kartatsion_state');
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            state = { ...state, ...parsed };
        } catch(e) {
            console.log('Ошибка загрузки состояния');
        }
    }
}

// СОХРАНЕНИЕ СОСТОЯНИЯ
function saveState() {
    localStorage.setItem('kartatsion_state', JSON.stringify(state));
}

// ИНИЦИАЛИЗАЦИЯ КАРТЫ
let map = L.map('map').setView(CONFIG.mapCenter, CONFIG.zoom);

// ДОБАВЛЯЕМ СЛОИ КАРТЫ
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap'
}).addTo(map);

// ДОБАВЛЯЕМ СПУТНИК GOOGLE
let googleSat = L.tileLayer('http://{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
    maxZoom: 20,
    subdomains: ['mt0', 'mt1', 'mt2', 'mt3']
});

let googleHybrid = L.tileLayer('http://{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', {
    maxZoom: 20,
    subdomains: ['mt0', 'mt1', 'mt2', 'mt3']
});

// КОНТРОЛ ДЛЯ ПЕРЕКЛЮЧЕНИЯ КАРТ
let baseMaps = {
    "OpenStreetMap": L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'),
    "Google Спутник": googleSat,
    "Google Гибрид": googleHybrid
};

L.control.layers(baseMaps).addTo(map);

// СЛОЙ ДЛЯ ТЕРРИТОРИЙ
let territoriesLayer = L.layerGroup().addTo(map);

// ЗАГРУЗКА СОСТОЯНИЯ
loadState();

// ФУНКЦИЯ ОБНОВЛЕНИЯ ИНТЕРФЕЙСА
function updateUI() {
    document.getElementById('balance').textContent = state.balance;
    document.getElementById('totalMeters').textContent = state.totalMeters;
    document.getElementById('modeStatus').textContent = state.diceMode ? '🎲 Умножение' : 'Обычный';
    
    updateDonateQueue();
    updateTerritoriesList();
    updateTopDonaters();
}

// ОБНОВЛЕНИЕ ОЧЕРЕДИ ДОНАТОВ
function updateDonateQueue() {
    let html = '';
    
    if (state.donateQueue.length === 0) {
        html = '<p style="color: #888; text-align: center;">Нет донатов в очереди</p>';
    } else {
        state.donateQueue.forEach((donate, index) => {
            html += `
                <div class="donate-item" id="donate-${index}">
                    <div class="donate-amount">${donate.amount} ₽</div>
                    <div class="donate-user">👤 ${donate.user}</div>
                    <div class="donate-message">💬 ${donate.message || 'Без сообщения'}</div>
                    ${state.diceMode ? '<div style="color: #ff0; font-size: 11px;">🎲 Режим умножения активен</div>' : ''}
                    <div class="donate-actions">
                        <button class="approve-btn" onclick="approveDonate(${index})">✅ Одобрить</button>
                        <button class="reject-btn" onclick="rejectDonate(${index})">❌ Удалить</button>
                    </div>
                </div>
            `;
        });
    }
    
    document.getElementById('donateQueue').innerHTML = html;
}

// ОБНОВЛЕНИЕ СПИСКА ТЕРРИТОРИЙ
function updateTerritoriesList() {
    let html = '';
    
    if (state.territories.length === 0) {
        html = '<p style="color: #888; text-align: center;">Пока нет территорий</p>';
    } else {
        state.territories.slice(-10).reverse().forEach(t => {
            html += `
                <div class="territory-item">
                    <div><b>${t.user}</b></div>
                    <div>📏 ${t.meters} м (${t.amount} ₽)</div>
                    <div>📍 ${t.lat.toFixed(4)}, ${t.lng.toFixed(4)}</div>
                </div>
            `;
        });
    }
    
    document.getElementById('territories').innerHTML = html;
}

// ОБНОВЛЕНИЕ ТОП СПОНСОРОВ
function updateTopDonaters() {
    // Собираем статистику по пользователям
    let stats = {};
    state.territories.forEach(t => {
        if (!stats[t.user]) {
            stats[t.user] = {
                total: t.amount,
                meters: t.meters,
                count: 1
            };
        } else {
            stats[t.user].total += t.amount;
            stats[t.user].meters += t.meters;
            stats[t.user].count++;
        }
    });
    
    // Сортируем
    let sorted = Object.entries(stats)
        .sort((a, b) => b[1].total - a[1].total)
        .slice(0, 5);
    
    let html = '';
    if (sorted.length === 0) {
        html = '<p style="color: #888; text-align: center;">Пока нет спонсоров</p>';
    } else {
        sorted.forEach(([user, data], index) => {
            let medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : '🎖️';
            html += `
                <div class="territory-item">
                    <div>${medal} <b>${user}</b></div>
                    <div>💰 ${data.total} ₽</div>
                    <div>📏 ${data.meters} м</div>
                </div>
            `;
        });
    }
    
    document.getElementById('topDonaters').innerHTML = html;
}

// ФУНКЦИЯ БРОСКА КУБИКА
function rollDice() {
    return Math.floor(Math.random() * 6) + 1;
}

// ПОКАЗ АНИМАЦИИ КУБИКА
function showDiceAnimation(value) {
    let diceDiv = document.createElement('div');
    diceDiv.className = 'dice-animation';
    diceDiv.textContent = `🎲 ${value}`;
    document.body.appendChild(diceDiv);
    
    setTimeout(() => {
        diceDiv.remove();
    }, 800);
}

// ПОКАЗ УВЕДОМЛЕНИЯ
function showNotification(text, type = 'info') {
    let notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 100px;
        left: 50%;
        transform: translateX(-50%);
        background: ${type === 'success' ? '#00b09b' : type === 'error' ? '#ee0979' : '#ff3366'};
        color: white;
        padding: 15px 30px;
        border-radius: 50px;
        z-index: 9999;
        animation: slideDown 0.3s;
        box-shadow: 0 0 30px rgba(255, 51, 102, 0.5);
        font-weight: bold;
    `;
    notification.textContent = text;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideUp 0.3s';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// ДОБАВЛЕНИЕ CSS ДЛЯ АНИМАЦИЙ
const style = document.createElement('style');
style.textContent = `
    @keyframes slideDown {
        from {
            opacity: 0;
            transform: translate(-50%, -50px);
        }
        to {
            opacity: 1;
            transform: translate(-50%, 0);
        }
    }
    
    @keyframes slideUp {
        from {
            opacity: 1;
            transform: translate(-50%, 0);
        }
        to {
            opacity: 0;
            transform: translate(-50%, -50px);
        }
    }
`;
document.head.appendChild(style);

// ОДОБРЕНИЕ ДОНАТА
function approveDonate(index) {
    let donate = state.donateQueue[index];
    
    let finalAmount = donate.amount;
    let diceResult = null;
    
    if (state.diceMode) {
        let dice = rollDice();
        diceResult = dice;
        showDiceAnimation(dice);
        
        if (dice % 2 === 0) {
            finalAmount = donate.amount * CONFIG.diceMultiplier;
            showNotification(`🎲 Выпало ${dice}! Сумма умножена на ${CONFIG.diceMultiplier}!`, 'success');
        } else {
            showNotification(`🎲 Выпало ${dice}! Без умножения`, 'info');
        }
    }
    
    // Удаляем из очереди
    state.donateQueue.splice(index, 1);
    
    // Добавляем на карту
    addToMap(donate.user, finalAmount, donate.message, diceResult);
    
    // Обновляем баланс
    state.balance += finalAmount;
    
    // Сохраняем
    saveState();
    updateUI();
    
    showNotification(`✅ Донат от ${donate.user} одобрен!`, 'success');
}

// ОТКЛОНЕНИЕ ДОНАТА
function rejectDonate(index) {
    let donate = state.donateQueue[index];
    state.donateQueue.splice(index, 1);
    
    saveState();
    updateUI();
    
    showNotification(`❌ Донат от ${donate.user} отклонен`, 'error');
}

// ДОБАВЛЕНИЕ НА КАРТУ
function addToMap(user, amount, message, diceResult = null) {
    let meters = Math.floor(amount / CONFIG.pricePerMeter);
    
    if (meters < 1) meters = 1;
    if (meters > CONFIG.maxMeters) meters = CONFIG.maxMeters;
    
    // Получаем центр карты или случайную позицию
    let center = map.getCenter();
    let latOffset = (Math.random() - 0.5) * 0.02;
    let lngOffset = (Math.random() - 0.5) * 0.02;
    
    let position = [center.lat + latOffset, center.lng + lngOffset];
    
    // Цвет в зависимости от режима
    let color = diceResult && diceResult % 2 === 0 ? '#ffd700' : '#ff3366';
    
    // Создаем маркер
    let markerIcon = L.divIcon({
        html: `🏁`,
        className: 'custom-marker',
        iconSize: [30, 30]
    });
    
    let marker = L.marker(position, {
        icon: markerIcon,
        draggable: true
    }).addTo(territoriesLayer);
    
    // Круг области
    let circle = L.circle(position, {
        color: color,
        fillColor: color,
        fillOpacity: 0.2,
        radius: meters * 5
    }).addTo(territoriesLayer);
    
    // Текст с метрами
    let text = L.marker(position, {
        icon: L.divIcon({
            html: `<div style="background: ${color}; color: white; padding: 2px 6px; border-radius: 10px; font-size: 10px; font-weight: bold;">${meters}м</div>`,
            className: 'meter-label',
            iconSize: [40, 20]
        })
    }).addTo(territoriesLayer);
    
    // Всплывающее окно
    let popupText = `
        <b>${user}</b><br>
        Метров: ${meters}<br>
        Сумма: ${amount} ₽<br>
        ${message ? '💬 ' + message : ''}
        ${diceResult ? '<br>🎲 Выпало: ' + diceResult : ''}
    `;
    
    marker.bindPopup(popupText);
    circle.bindPopup(popupText);
    text.bindPopup(popupText);
    
    // Сохраняем в состояние
    state.territories.push({
        user: user,
        amount: amount,
        meters: meters,
        lat: position[0],
        lng: position[1],
        message: message,
        diceResult: diceResult,
        color: color
    });
    
    state.totalMeters += meters;
    
    // Анимация
    let markerElement = marker.getElement();
    if (markerElement) {
        markerElement.style.animation = 'bounce 0.8s';
    }
    
    // Сохраняем
    saveState();
}

// ПЕРЕКЛЮЧЕНИЕ РЕЖИМА КУБИКА
function toggleDiceMode() {
    state.diceMode = !state.diceMode;
    saveState();
    updateUI();
    showNotification(state.diceMode ? '🎲 Режим умножения активирован' : '❌ Режим умножения отключен', 'info');
}

// ЦЕНТРИРОВАНИЕ КАРТЫ
function centerMap() {
    map.setView(CONFIG.mapCenter, CONFIG.zoom);
    showNotification('📍 Карта центрирована', 'info');
}

// СБРОС КАРТЫ
function resetMap() {
    if (confirm('Точно очистить все территории?')) {
        territoriesLayer.clearLayers();
        state.territories = [];
        state.balance = 0;
        state.totalMeters = 0;
        saveState();
        updateUI();
        showNotification('🔄 Карта сброшена', 'info');
    }
}

// ДОБАВЛЕНИЕ ТЕСТОВОГО ДОНАТА
function addTestDonate() {
    let name = document.getElementById('testName').value || 'Иван';
    let amount = parseInt(document.getElementById('testAmount').value) || 500;
    let message = document.getElementById('testMessage').value || '';
    
    if (amount < 50) {
        showNotification('Минимальная сумма 50 ₽', 'error');
        return;
    }
    
    state.donateQueue.push({
        user: name,
        amount: amount,
        message: message,
        timestamp: Date.now()
    });
    
    saveState();
    updateUI();
    showNotification(`📨 Тестовый донат от ${name} добавлен`, 'success');
    
    // Очищаем поле сообщения (оставляем имя и сумму)
    document.getElementById('testMessage').value = '';
}

// ДОБАВЛЕНИЕ СЛУЧАЙНОГО ДОНАТА (ДЛЯ ТЕСТА)
function addRandomDonate() {
    let names = ['Иван', 'Анна', 'Дмитрий', 'Елена', 'Алексей', 'Мария', 'Константин', 'Ольга'];
    let messages = ['Круто!', 'Забираю', 'Моя территория', 'Вперед!', 'Держи', 'Лучший стрим'];
    
    let randomName = names[Math.floor(Math.random() * names.length)];
    let randomAmount = Math.floor(Math.random() * 1000) + 100;
    let randomMessage = messages[Math.floor(Math.random() * messages.length)];
    
    state.donateQueue.push({
        user: randomName,
        amount: randomAmount,
        message: randomMessage,
        timestamp: Date.now()
    });
    
    saveState();
    updateUI();
}

// АВТОМАТИЧЕСКОЕ ДОБАВЛЕНИЕ ТЕСТОВЫХ ДОНАТОВ (КАЖДЫЕ 15 СЕКУНД)
setInterval(addRandomDonate, 15000);

// ОБРАБОТКА КЛАВИШ ДЛЯ ПЕРЕМЕЩЕНИЯ МАРКЕРОВ
document.addEventListener('keydown', (e) => {
    // Ищем выделенный маркер (с открытым попапом)
    let selectedMarker = null;
    territoriesLayer.eachLayer(layer => {
        if (layer instanceof L.Marker && layer.isPopupOpen()) {
            selectedMarker = layer;
        }
    });
    
    if (selectedMarker) {
        let latlng = selectedMarker.getLatLng();
        let step = 0.0002;
        
        switch(e.key) {
            case 'ArrowLeft':
                latlng.lng -= step;
                e.preventDefault();
                break;
            case 'ArrowRight':
                latlng.lng += step;
                e.preventDefault();
                break;
            case 'ArrowUp':
                latlng.lat += step;
                e.preventDefault();
                break;
            case 'ArrowDown':
                latlng.lat -= step;
                e.preventDefault();
                break;
        }
        
        // Перемещаем маркер
        selectedMarker.setLatLng(latlng);
        
        // Перемещаем связанные элементы
        territoriesLayer.eachLayer(layer => {
            if (layer instanceof L.Circle && layer.getLatLng().equals(selectedMarker.getLatLng())) {
                layer.setLatLng(latlng);
            }
            if (layer instanceof L.Marker && layer !== selectedMarker && layer.getLatLng().equals(selectedMarker.getLatLng())) {
                layer.setLatLng(latlng);
            }
        });
        
        // Обновляем в состоянии
        let markerPos = selectedMarker.getLatLng();
        state.territories.forEach(t => {
            if (Math.abs(t.lat - markerPos.lat) < 0.001 && Math.abs(t.lng - markerPos.lng) < 0.001) {
                t.lat = markerPos.lat;
                t.lng = markerPos.lng;
            }
        });
        
        saveState();
    }
});

// ПЕРВОНАЧАЛЬНОЕ ОБНОВЛЕНИЕ
updateUI();

// ДОБАВЛЯЕМ НЕСКОЛЬКО ТЕСТОВЫХ ТЕРРИТОРИЙ ПРИ СТАРТЕ
setTimeout(() => {
    if (state.territories.length === 0) {
        addToMap('Тест', 500, 'Привет!');
        addToMap('Тест2', 300, 'Вторая');
    }
}, 1000);