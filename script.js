const STORAGE_KEY = 'love_diary_entries';

let selectedMood = '';
let uploadedImages = [];

document.addEventListener('DOMContentLoaded', function() {
    initEmojiSelector();
    initImageUpload();
    initSaveButton();
    loadEntries();
    createImageModal();
});

function initEmojiSelector() {
    const emojis = document.querySelectorAll('.emoji');
    emojis.forEach(emoji => {
        emoji.addEventListener('click', function() {
            emojis.forEach(e => e.classList.remove('selected'));
            this.classList.add('selected');
            selectedMood = this.dataset.mood;
        });
    });
}

function initImageUpload() {
    const imageInput = document.getElementById('image-input');
    const imagePreview = document.getElementById('image-preview');

    imageInput.addEventListener('change', function(e) {
        const files = Array.from(e.target.files);
        
        files.forEach(file => {
            if (file.type.startsWith('image/')) {
                const reader = new FileReader();
                reader.onload = function(event) {
                    const imageData = event.target.result;
                    uploadedImages.push(imageData);
                    renderPreview(imageData);
                };
                reader.readAsDataURL(file);
            }
        });
        
        imageInput.value = '';
    });
}

function renderPreview(imageData) {
    const imagePreview = document.getElementById('image-preview');
    const previewItem = document.createElement('div');
    previewItem.className = 'preview-item';
    previewItem.innerHTML = `
        <img src="${imageData}" alt="预览">
        <span class="remove-image">×</span>
    `;
    
    previewItem.querySelector('.remove-image').addEventListener('click', function() {
        const index = uploadedImages.indexOf(imageData);
        if (index > -1) {
            uploadedImages.splice(index, 1);
        }
        previewItem.remove();
    });
    
    imagePreview.appendChild(previewItem);
}

function initSaveButton() {
    const saveBtn = document.getElementById('save-btn');
    saveBtn.addEventListener('click', saveEntry);
}

function saveEntry() {
    const text = document.getElementById('diary-text').value.trim();
    
    if (!text && uploadedImages.length === 0) {
        alert('请写下一些内容或上传图片再保存哦~ 💕');
        return;
    }

    const entry = {
        id: Date.now(),
        date: new Date().toISOString(),
        text: text,
        mood: selectedMood,
        images: [...uploadedImages]
    };

    const entries = getEntries();
    entries.unshift(entry);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));

    resetForm();
    loadEntries();
    
    showNotification('记录保存成功！💕');
}

function getEntries() {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
}

function resetForm() {
    document.getElementById('diary-text').value = '';
    document.getElementById('image-preview').innerHTML = '';
    document.querySelectorAll('.emoji').forEach(e => e.classList.remove('selected'));
    selectedMood = '';
    uploadedImages = [];
}

function loadEntries() {
    const timeline = document.getElementById('timeline');
    const entries = getEntries();

    if (entries.length === 0) {
        timeline.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">💌</div>
                <div class="empty-state-text">还没有记录呢，写下第一条甜蜜回忆吧~</div>
            </div>
        `;
        return;
    }

    timeline.innerHTML = entries.map(entry => createEntryHTML(entry)).join('');

    document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = parseInt(this.dataset.id);
            deleteEntry(id);
        });
    });

    document.querySelectorAll('.timeline-image').forEach(img => {
        img.addEventListener('click', function() {
            const src = this.querySelector('img').src;
            openImageModal(src);
        });
    });
}

function createEntryHTML(entry) {
    const date = new Date(entry.date);
    const dateStr = formatDate(date);
    const moodEmoji = getMoodEmoji(entry.mood);

    const imagesHTML = entry.images && entry.images.length > 0 
        ? `<div class="timeline-images">
            ${entry.images.map(img => `
                <div class="timeline-image">
                    <img src="${img}" alt="手账图片">
                </div>
            `).join('')}
           </div>`
        : '';

    return `
        <div class="timeline-item">
            <div class="timeline-card">
                <div class="timeline-header">
                    <span class="timeline-date">${dateStr}</span>
                    ${moodEmoji ? `<span class="timeline-mood">${moodEmoji}</span>` : ''}
                </div>
                ${entry.text ? `<div class="timeline-content">${escapeHtml(entry.text)}</div>` : ''}
                ${imagesHTML}
                <button class="delete-btn" data-id="${entry.id}">🗑️ 删除</button>
                <div style="clear: both;"></div>
            </div>
        </div>
    `;
}

function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    const weekday = weekdays[date.getDay()];
    
    return `${year}年${month}月${day}日 ${weekday} ${hours}:${minutes}`;
}

function getMoodEmoji(mood) {
    const moodMap = {
        'happy': '😊',
        'love': '🥰',
        'excited': '🤩',
        'peace': '😌',
        'miss': '🥺',
        'cry': '😭',
        'angry': '😤',
        'kiss': '😘'
    };
    return moodMap[mood] || '';
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function deleteEntry(id) {
    if (confirm('确定要删除这条记录吗？')) {
        let entries = getEntries();
        entries = entries.filter(entry => entry.id !== id);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
        loadEntries();
        showNotification('记录已删除');
    }
}

function createImageModal() {
    const modal = document.createElement('div');
    modal.className = 'image-modal';
    modal.id = 'image-modal';
    modal.innerHTML = `
        <span class="close-modal">&times;</span>
        <img src="" alt="大图">
    `;
    document.body.appendChild(modal);

    modal.querySelector('.close-modal').addEventListener('click', closeImageModal);
    modal.addEventListener('click', function(e) {
        if (e.target === modal) {
            closeImageModal();
        }
    });
}

function openImageModal(src) {
    const modal = document.getElementById('image-modal');
    modal.querySelector('img').src = src;
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeImageModal() {
    const modal = document.getElementById('image-modal');
    modal.classList.remove('active');
    document.body.style.overflow = '';
}

function showNotification(message) {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: linear-gradient(135deg, #81d4fa, #4fc3f7);
        color: white;
        padding: 12px 24px;
        border-radius: 25px;
        font-size: 0.95rem;
        box-shadow: 0 4px 15px rgba(0,0,0,0.2);
        z-index: 1001;
        animation: slideDown 0.3s ease;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideUp 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 2000);
}

const style = document.createElement('style');
style.textContent = `
    @keyframes slideDown {
        from {
            opacity: 0;
            transform: translateX(-50%) translateY(-20px);
        }
        to {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
        }
    }
    @keyframes slideUp {
        from {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
        }
        to {
            opacity: 0;
            transform: translateX(-50%) translateY(-20px);
        }
    }
`;
document.head.appendChild(style);
