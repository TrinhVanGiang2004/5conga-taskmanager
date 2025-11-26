// --- 1. AUTH GUARD & INIT ---
// Kiểm tra đăng nhập ngay lập tức
const currentUserData = localStorage.getItem('currentUser');
if (!currentUserData) {
    window.location.href = 'login.html'; 
}

// Lấy thông tin user
const userObj = JSON.parse(currentUserData);
// TẠO DATA_KEY DỰA TRÊN EMAIL (Để tách biệt dữ liệu từng người)
const DATA_KEY = 'tasks_' + (userObj ? userObj.email : 'default');

// --- 2. DOM ELEMENTS & VARIABLES ---
// Đợi HTML tải xong mới chạy các lệnh thao tác DOM
document.addEventListener('DOMContentLoaded', () => {
    
    // Hiển thị lời chào
    if (userObj) {
        const welcomeEl = document.getElementById('welcomeMsg');
        if(welcomeEl) welcomeEl.innerHTML = `Xin chào, <span style="color:#d2202c">${userObj.name}</span>!`;
    }

    // Khởi tạo dữ liệu
    initData();
    
    // Render lần đầu
    renderTasks();

    // Gán sự kiện cho các nút (Để code JS tách biệt hoàn toàn khỏi HTML)
    document.querySelector('.btn-add').addEventListener('click', openModal);
    document.getElementById('searchInput').addEventListener('keyup', handleSearch);
    
    // Xử lý nút Đăng xuất
    const logoutBtn = document.querySelector('a[onclick="logout()"]'); // Hoặc gán ID cho nút logout
    if(logoutBtn) {
        logoutBtn.removeAttribute('onclick'); // Xóa onclick trong HTML đi cho sạch
        logoutBtn.addEventListener('click', logout);
    }
    
    // Chuyển trang mượt
    initPageTransition();
});

// --- 3. QUẢN LÝ DỮ LIỆU ---
let tasks = [];
let currentFilter = 'all';
let searchTerm = '';

function initData() {
    tasks = JSON.parse(localStorage.getItem(DATA_KEY)) || [];
    // Tạo dữ liệu mẫu nếu chưa có
    if (tasks.length === 0) {
        tasks = [{ 
            id: Date.now(), 
            name: "Chào mừng bạn mới!", 
            desc: "Đây là dữ liệu riêng của bạn. Thử thêm việc mới xem!", 
            priority: "Medium", 
            tag: "System", 
            assignee: userObj.name, 
            date: new Date().toISOString().split('T')[0], 
            status: "todo" 
        }];
        localStorage.setItem(DATA_KEY, JSON.stringify(tasks));
    }
}

// --- 4. RENDER GIAO DIỆN ---
function renderTasks() {
    const grid = document.getElementById('taskGrid');
    if(!grid) return;
    
    grid.innerHTML = '';

    const filtered = tasks.filter(t => {
        const matchStatus = currentFilter === 'all' || t.status === currentFilter;
        const matchSearch = t.name.toLowerCase().includes(searchTerm.toLowerCase());
        return matchStatus && matchSearch;
    });

    if(filtered.length === 0) {
        grid.innerHTML = `<div class="empty-state" style="text-align:center; grid-column:1/-1; padding:40px; color:#888;">
            <i class="fa-solid fa-box-open" style="font-size:40px; margin-bottom:10px; opacity:0.5"></i>
            <p>Không tìm thấy công việc nào.</p>
        </div>`;
    }

    filtered.forEach(task => {
        let pClass = task.priority.toLowerCase();
        let icon = task.status === 'done' ? 'fa-circle-check' : (task.status === 'doing' ? 'fa-spinner fa-spin' : 'fa-circle');
        let dateShow = task.date ? task.date.split('-').reverse().join('/') : '---';
        let opacityStyle = task.status === 'done' ? 'opacity: 0.7;' : '';
        let strikeStyle = task.status === 'done' ? 'text-decoration: line-through; color:#aaa' : '';

        // Tạo phần tử HTML
        const card = document.createElement('div');
        card.className = 'task-card';
        card.style = opacityStyle;
        card.id = `card-${task.id}`;
        card.innerHTML = `
            <div class="card-header">
                <i class="fa-solid ${icon} task-status-icon ${task.status}"></i>
                <span class="priority-badge ${pClass}">${task.priority}</span>
            </div>
            <h3 class="task-title" style="${strikeStyle}">${task.name}</h3>
            <p class="task-desc">${task.desc || 'Không có mô tả'}</p>
            <div class="card-meta">
                <span class="meta-tag">${task.tag || 'Chung'}</span>
                <span class="meta-assignee"><i class="fa-solid fa-user"></i> ${task.assignee || 'Me'}</span>
            </div>
            <div class="card-footer">
                <span><i class="fa-regular fa-calendar"></i> ${dateShow}</span>
                <div class="card-actions">
                    ${task.status !== 'done' ? `<button class="btn-check" style="color:#27ae60"><i class="fa-solid fa-check"></i></button>` : ''}
                    <button class="btn-edit"><i class="fa-solid fa-pen"></i></button>
                    <button class="btn-delete"><i class="fa-solid fa-trash"></i></button>
                </div>
            </div>
        `;

        // Gán sự kiện trực tiếp (Thay vì onclick trong HTML)
        if(task.status !== 'done') {
            card.querySelector('.btn-check').addEventListener('click', () => quickComplete(task.id));
        }
        card.querySelector('.btn-edit').addEventListener('click', () => editTask(task.id));
        card.querySelector('.btn-delete').addEventListener('click', () => deleteTask(task.id));

        grid.appendChild(card);
    });
    updateStats();
}

function updateStats() {
    document.getElementById('countTotal').innerText = tasks.length;
    document.getElementById('countDone').innerText = tasks.filter(t => t.status === 'done').length;
    document.getElementById('countDoing').innerText = tasks.filter(t => t.status === 'doing').length;
    document.getElementById('countTodo').innerText = tasks.filter(t => t.status === 'todo').length;
}

// --- 5. CÁC CHỨC NĂNG CRUD ---
const modal = document.getElementById('taskModal');

function openModal() {
    modal.classList.add('open');
    document.getElementById('modalTitle').innerText = "Thêm tác vụ";
    ['taskId', 'taskName', 'taskDesc', 'taskAssignee', 'taskTag', 'taskDate'].forEach(id => document.getElementById(id).value = '');
    document.getElementById('taskPriority').value = 'Medium';
    document.getElementById('taskStatus').value = 'todo';
}

// Gán sự kiện đóng modal
document.querySelector('.btn-cancel').addEventListener('click', () => modal.classList.remove('open'));
document.querySelector('.btn-save').addEventListener('click', saveTask);
window.addEventListener('click', (e) => { if(e.target === modal) modal.classList.remove('open'); });

function saveTask() {
    const id = document.getElementById('taskId').value;
    const name = document.getElementById('taskName').value;
    
    if(!name) { showToast('Lỗi', 'Vui lòng nhập tên công việc', 'error'); return; }

    const newTask = {
        id: id ? Number(id) : Date.now(),
        name: name,
        desc: document.getElementById('taskDesc').value,
        assignee: document.getElementById('taskAssignee').value,
        tag: document.getElementById('taskTag').value,
        priority: document.getElementById('taskPriority').value,
        date: document.getElementById('taskDate').value,
        status: document.getElementById('taskStatus').value
    };

    if(id) {
        const index = tasks.findIndex(t => t.id == id);
        tasks[index] = newTask;
        showToast('Cập nhật', 'Đã sửa thông tin công việc', 'info');
    } else {
        tasks.push(newTask);
        showToast('Thành công', 'Đã thêm công việc mới', 'success');
    }
    
    localStorage.setItem(DATA_KEY, JSON.stringify(tasks));
    modal.classList.remove('open');
    renderTasks();
}

function editTask(id) {
    const t = tasks.find(x => x.id === id);
    openModal();
    document.getElementById('modalTitle').innerText = "Sửa tác vụ";
    document.getElementById('taskId').value = t.id;
    document.getElementById('taskName').value = t.name;
    document.getElementById('taskDesc').value = t.desc;
    document.getElementById('taskAssignee').value = t.assignee;
    document.getElementById('taskTag').value = t.tag;
    document.getElementById('taskPriority').value = t.priority;
    document.getElementById('taskDate').value = t.date;
    document.getElementById('taskStatus').value = t.status;
}

function deleteTask(id) {
    if(confirm('Xóa tác vụ này?')) {
        tasks = tasks.filter(t => t.id !== id);
        localStorage.setItem(DATA_KEY, JSON.stringify(tasks));
        renderTasks();
        showToast('Đã xóa', 'Xóa thành công', 'warning');
    }
}

function quickComplete(id) {
    const idx = tasks.findIndex(t => t.id == id);
    if (idx > -1) {
        const card = document.getElementById(`card-${id}`);
        card.style.transform = "scale(1.02)";
        card.style.borderColor = "#2ecc71";
        setTimeout(() => {
            tasks[idx].status = 'done';
            localStorage.setItem(DATA_KEY, JSON.stringify(tasks));
            renderTasks();
            showToast('Tuyệt vời', 'Đã hoàn thành!', 'success');
        }, 300);
    }
}

// --- 6. CÁC HÀM HỖ TRỢ (HELPERS) ---
function handleSearch() {
    searchTerm = document.getElementById('searchInput').value;
    renderTasks();
}

// Hàm này cần expose ra window để HTML gọi được (nếu dùng onchange="filterData(...)")
window.filterData = function(status) {
    currentFilter = status;
    renderTasks();
}

function logout() {
    if(confirm('Đăng xuất khỏi tài khoản này?')) {
        localStorage.removeItem('currentUser');
        document.body.classList.add('is-leaving');
        setTimeout(() => window.location.href = 'login.html', 500);
    }
}

function showToast(title, message, type) {
    const main = document.getElementById('toast-box');
    if(main) {
        const toast = document.createElement('div');
        const colors = { success: 'toast--success', info: 'toast--info', warning: 'toast--warning', error: 'toast--error' };
        const icons = { success: 'fa-circle-check', info: 'fa-circle-info', warning: 'fa-circle-exclamation', error: 'fa-circle-xmark' };
        
        toast.classList.add('toast', colors[type]);
        toast.innerHTML = `<div class="toast__icon"><i class="fa-solid ${icons[type]}"></i></div><div class="toast__body"><h3 class="toast__title">${title}</h3><p class="toast__msg">${message}</p></div>`;
        
        main.appendChild(toast);
        setTimeout(() => main.removeChild(toast), 3000);
    }
}

function initPageTransition() {
    document.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', e => {
            const href = link.getAttribute('href');
            if(href && !href.startsWith('#') && link.target !== '_blank' && !link.getAttribute('onclick')) {
                e.preventDefault();
                document.body.classList.add('is-leaving');
                setTimeout(() => window.location.href = href, 400);
            }
        });
    });
}