// CORE APPLICATION STATE
        const INITIAL_CATEGORIES = [
            { id: 'cat-1', nama: 'Makanan', type: 'expense', color: '#EF4444' },
            { id: 'cat-2', nama: 'Transportasi', type: 'expense', color: '#F59E0B' },
            { id: 'cat-3', nama: 'Belanja', type: 'expense', color: '#3B82F6' },
            { id: 'cat-4', nama: 'Hiburan', type: 'expense', color: '#8B5CF6' },
            { id: 'cat-5', nama: 'Gaji', type: 'income', color: '#10B981' },
            { id: 'cat-6', nama: 'Investasi', type: 'income', color: '#06B6D4' },
        ];

        const INITIAL_TRANSACTIONS = [
            { id: 'tx-1', wallet_id: 'w-1', category_id: 'cat-5', type: 'income', amount: 5000000, description: 'Gaji Pokok Juli', transaction_date: '2026-07-01' },
            { id: 'tx-2', wallet_id: 'w-1', category_id: 'cat-1', type: 'expense', amount: 35000, description: 'Makan Nasi Padang', transaction_date: '2026-07-02' },
            { id: 'tx-3', wallet_id: 'w-1', category_id: 'cat-2', type: 'expense', amount: 20000, description: 'Ojek Online', transaction_date: '2026-07-02' },
            { id: 'tx-4', wallet_id: 'w-1', category_id: 'cat-3', type: 'expense', amount: 150000, description: 'Beli Kaos Kaki', transaction_date: '2026-07-03' },
            { id: 'tx-5', wallet_id: 'w-1', category_id: 'cat-6', type: 'income', amount: 1200000, description: 'Dividen Saham', transaction_date: '2026-07-03' },
        ];

        const INITIAL_WA_LOGS = [
            { id: 'log-1', sender: '628123456789', message: 'Gaji 5000000', status: 'success', created_at: '2026-07-01 08:00' },
            { id: 'log-2', sender: '628123456789', message: 'Makan Nasi Padang 35000', status: 'success', created_at: '2026-07-02 12:30' },
        ];

        const state = {
            isLoggedIn: true, // Defaulting true for easy immersive preview
            user: { nama: 'Muhammad Rian', email: 'rian@example.com' },
            activeTab: 'dashboard',
            walletBalance: 0,
            categories: [...INITIAL_CATEGORIES],
            transactions: [...INITIAL_TRANSACTIONS],
            waLogs: [...INITIAL_WA_LOGS],
            waChatHistory: [
                { sender: 'bot', text: 'Halo! Saya FinanceBot. Silakan ketik transaksi Anda di sini (misal: "Makan Ayam 25000" atau "Tambah saldo 500000"). Saya akan otomatis mencatatnya!', time: '10:00' }
            ],
            editingTxId: null,
            editingCatId: null,
            // Filtering system states
            filter: {
                search: '',
                type: 'all',
                cat: 'all',
                dateStart: '',
                dateEnd: ''
            }
        };

        // DOM elements cache references
        const authContainer = document.getElementById('auth-container');
        const mainAppContainer = document.getElementById('main-app-container');
        const sidebar = document.getElementById('sidebar');
        
        let categoryChartInstance = null;

        // Helper function: Format Number to Rupiah
        function formatRupiah(number) {
            return new Intl.NumberFormat('id-ID', {
                style: 'currency',
                currency: 'IDR',
                minimumFractionDigits: 0
            }).format(number);
        }

        // Helper function: Format Dates nicely
        function formatDateString(dateStr) {
            const options = { year: 'numeric', month: 'long', day: 'numeric' };
            return new Date(dateStr).toLocaleDateString('id-ID', options);
        }

        // Calculate and balance state aggregates
        function recalculateBalance() {
            let totalIncome = 0;
            let totalExpense = 0;
            state.transactions.forEach(t => {
                if (t.type === 'income') {
                    totalIncome += Number(t.amount);
                } else {
                    totalExpense += Number(t.amount);
                }
            });
            state.walletBalance = totalIncome - totalExpense;
        }

        // Show toast pop-ups gracefully
        function showToast(message, type = 'success') {
            const toast = document.getElementById('toast-notif');
            const toastMsg = document.getElementById('toast-msg');
            const iconBg = document.getElementById('toast-icon-bg');
            const icon = document.getElementById('toast-icon');

            toastMsg.innerText = message;
            
            // Adjust styles based on type
            if (type === 'error') {
                iconBg.className = 'toast-icon-bg bg-rose-light text-rose';
                icon.setAttribute('data-lucide', 'info');
            } else if (type === 'info') {
                iconBg.className = 'toast-icon-bg bg-sky-light text-sky';
                icon.setAttribute('data-lucide', 'help-circle');
            } else {
                iconBg.className = 'toast-icon-bg bg-emerald-light text-emerald';
                icon.setAttribute('data-lucide', 'check-circle');
            }

            lucide.createIcons();

            // Slide in animation
            toast.classList.remove('translate-y-[-100px]', 'opacity-0');
            toast.classList.add('translate-y-0', 'opacity-100');

            setTimeout(() => {
                toast.classList.add('translate-y-[-100px]', 'opacity-0');
                toast.classList.remove('translate-y-0', 'opacity-100');
            }, 4000);
        }

        // Authentication management functions
        function toggleAuthMode(mode) {
            const loginForm = document.getElementById('login-form');
            const registerForm = document.getElementById('register-form');
            if (mode === 'register') {
                loginForm.classList.add('hidden');
                registerForm.classList.remove('hidden');
            } else {
                loginForm.classList.remove('hidden');
                registerForm.classList.add('hidden');
            }
        }

        document.getElementById('login-form').addEventListener('submit', function(e) {
            e.preventDefault();
            const email = document.getElementById('login-email').value;
            state.user = { nama: email.split('@')[0].toUpperCase(), email };
            state.isLoggedIn = true;
            syncAuthState();
            showToast('Selamat Datang di FinanceBot Dashboard!');
        });

        document.getElementById('register-form').addEventListener('submit', function(e) {
            e.preventDefault();
            const name = document.getElementById('reg-name').value;
            const email = document.getElementById('reg-email').value;
            const password = document.getElementById('reg-password').value;
            const confirm = document.getElementById('reg-confirm').value;

            if (password !== confirm) {
                showToast('Password konfirmasi tidak cocok', 'error');
                return;
            }

            state.user = { nama: name, email };
            state.isLoggedIn = true;
            syncAuthState();
            showToast('Akun berhasil dibuat! Selamat bergabung.');
        });

        function quickLogin() {
            state.user = { nama: 'Muhammad Rian', email: 'rian@example.com' };
            state.isLoggedIn = true;
            syncAuthState();
            showToast('Masuk sebagai demo akun!');
        }

        function performLogout() {
            state.isLoggedIn = false;
            syncAuthState();
            showToast('Anda telah keluar dari sistem.', 'info');
        }

        function syncAuthState() {
            if (state.isLoggedIn) {
                authContainer.classList.add('hidden');
                mainAppContainer.classList.remove('hidden');
                // Set Profile metadata
                document.getElementById('user-avatar').innerText = state.user.nama.charAt(0);
                document.getElementById('user-display-name').innerText = state.user.nama;
                document.getElementById('user-display-email').innerText = state.user.email;
                renderApp();
            } else {
                authContainer.classList.remove('hidden');
                mainAppContainer.classList.add('hidden');
            }
        }

        // WhatsApp simulated NLP parser engines
        function processWaParser(message) {
            const cleanMsg = message.trim().toLowerCase();
            let responseText = '';
            let status = 'error';
            const now = new Date();
            const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
            const dateISO = now.toISOString().split('T')[0];

            // Match Tambah Saldo command patterns
            if (cleanMsg.includes('tambah saldo') || cleanMsg.includes('saldo tambah')) {
                const numbers = cleanMsg.match(/\d+/g);
                if (numbers && numbers.length > 0) {
                    const amount = parseFloat(numbers[0]);
                    const newTx = {
                        id: `tx-${Date.now()}`,
                        wallet_id: 'w-1',
                        category_id: 'cat-6', // Default Investasi / Gaji / Pemasukan
                        type: 'income',
                        amount: amount,
                        description: 'Tambah Saldo (WhatsApp)',
                        transaction_date: dateISO
                    };
                    state.transactions.unshift(newTx);
                    recalculateBalance();
                    
                    state.waLogs.unshift({
                        id: `log-${Date.now()}`,
                        sender: '628123456789',
                        message: message,
                        status: 'success',
                        created_at: now.toISOString().replace('T', ' ').substring(0, 16)
                    });

                    responseText = `✅ BERHASIL! Menambahkan saldo sebesar ${formatRupiah(amount)}. Saldo Anda saat ini adalah: ${formatRupiah(state.walletBalance)}.`;
                    status = 'success';
                } else {
                    responseText = `❌ Gagal memproses saldo. Harap sertakan angka nominal transaksi. Contoh: "Tambah saldo 500000"`;
                }
            }
            // Match balance check command
            else if (cleanMsg === 'saldo') {
                responseText = `💰 *Informasi Saldo Anda*:\n\nSaldo Saat Ini: *${formatRupiah(state.walletBalance)}*\nSistem diupdate real-time. Ketik "Riwayat" untuk melihat aktivitas terakhir.`;
                status = 'success';
            }
            // Match history check command
            else if (cleanMsg === 'riwayat') {
                const lastThree = state.transactions.slice(0, 3);
                const listText = lastThree.map(t => `- [${t.type === 'income' ? 'pemasukan' : 'pengeluaran'}] ${t.description}: ${formatRupiah(t.amount)}`).join('\n');
                responseText = `📜 *3 Transaksi Terakhir Anda*:\n\n${listText || 'Belum ada transaksi.'}\n\nKunjungi dashboard website untuk melihat detail lengkap laporan keuangan Anda.`;
                status = 'success';
            }
            // Match custom expenses/income pattern e.g. "Makan bakso 25000"
            else {
                const numbers = cleanMsg.match(/\d+/g);
                if (numbers && numbers.length > 0) {
                    const amount = parseFloat(numbers[0]);
                    let description = message.replace(/[0-9]/g, '').trim();
                    
                    let type = 'expense';
                    let categoryId = 'cat-1'; // Makanan
                    const lowerDesc = description.toLowerCase();
                    
                    if (lowerDesc.includes('gaji') || lowerDesc.includes('bonus') || lowerDesc.includes('pemasukan') || lowerDesc.includes('saham') || lowerDesc.includes('jual')) {
                        type = 'income';
                        categoryId = 'cat-5'; // Gaji
                    } else {
                        // Heuristic category detection matching
                        if (lowerDesc.includes('bensin') || lowerDesc.includes('ojek') || lowerDesc.includes('gojek') || lowerDesc.includes('grab') || lowerDesc.includes('transport') || lowerDesc.includes('mobil') || lowerDesc.includes('motor')) {
                            categoryId = 'cat-2'; // Transportasi
                        } else if (lowerDesc.includes('belanja') || lowerDesc.includes('baju') || lowerDesc.includes('tas') || lowerDesc.includes('sepatu') || lowerDesc.includes('checkout') || lowerDesc.includes('tokopedia') || lowerDesc.includes('shopee')) {
                            categoryId = 'cat-3'; // Belanja
                        } else if (lowerDesc.includes('makan') || lowerDesc.includes('minum') || lowerDesc.includes('bakso') || lowerDesc.includes('kopi') || lowerDesc.includes('nasipadang') || lowerDesc.includes('cemilan')) {
                            categoryId = 'cat-1'; // Makanan
                        } else if (lowerDesc.includes('nonton') || lowerDesc.includes('bioskop') || lowerDesc.includes('game') || lowerDesc.includes('healing') || lowerDesc.includes('wisata') || lowerDesc.includes('netflix')) {
                            categoryId = 'cat-4'; // Hiburan
                        }
                    }

                    const newTx = {
                        id: `tx-${Date.now()}`,
                        wallet_id: 'w-1',
                        category_id: categoryId,
                        type,
                        amount,
                        description: description || (type === 'income' ? 'Pemasukan WA' : 'Pengeluaran WA'),
                        transaction_date: dateISO
                    };

                    state.transactions.unshift(newTx);
                    recalculateBalance();

                    state.waLogs.unshift({
                        id: `log-${Date.now()}`,
                        sender: '628123456789',
                        message: message,
                        status: 'success',
                        created_at: now.toISOString().replace('T', ' ').substring(0, 16)
                    });

                    const foundCat = state.categories.find(c => c.id === categoryId);
                    responseText = `✅ BERHASIL DICATAT!\n\n📋 *Rincian Transaksi*:\n- Deskripsi: ${description || (type === 'income' ? 'Pemasukan' : 'Pengeluaran')}\n- Kategori: ${foundCat ? foundCat.nama : 'Lainnya'}\n- Nominal: *${formatRupiah(amount)}*\n- Jenis: *${type === 'income' ? 'Pemasukan (Saldo +)' : 'Pengeluaran (Saldo -)'}*\n\nSaldo Anda sekarang: *${formatRupiah(state.walletBalance)}*`;
                    status = 'success';
                } else {
                    responseText = `🤖 Maaf, saya tidak mengerti format pesan tersebut. \n\nCobalah ketik dengan pola berikut:\n- *"Makan bakso 25000"*\n- *"Gaji 5000000"*\n- *"Tambah saldo 200000"*\n- *"Saldo"* (untuk cek saldo)\n- *"Riwayat"* (cek daftar terakhir)`;
                    
                    state.waLogs.unshift({
                        id: `log-${Date.now()}`,
                        sender: '628123456789',
                        message: message,
                        status: 'failed',
                        created_at: now.toISOString().replace('T', ' ').substring(0, 16)
                    });
                }
            }

            state.waChatHistory.push({
                sender: 'bot',
                text: responseText,
                time: timeStr
            });

            renderApp();
        }

        // Charts Initializers and updates
        function updateCharts() {
            // Guard: Only attempt to update chart if the dashboard tab is currently active
            if (state.activeTab !== 'dashboard') {
                return;
            }

            const canvasElement = document.getElementById('categoryChart');
            if (!canvasElement) return;

            // Group category and values
            const categorySums = {};
            state.transactions.forEach(t => {
                if (!categorySums[t.category_id]) categorySums[t.category_id] = 0;
                categorySums[t.category_id] += Number(t.amount);
            });

            const labels = [];
            const dataValues = [];
            const backgroundColors = [];

            Object.keys(categorySums).forEach(catId => {
                const cat = state.categories.find(c => c.id === catId);
                labels.push(cat ? cat.nama : 'Lain-lain');
                dataValues.push(categorySums[catId]);
                backgroundColors.push(cat ? cat.color : '#9CA3AF');
            });

            const ctx = canvasElement.getContext('2d');

            if (categoryChartInstance) {
                categoryChartInstance.destroy();
            }

            if (labels.length === 0) {
                // Render placeholder empty state to prevent Chart.js layout crash
                categoryChartInstance = new Chart(ctx, {
                    type: 'doughnut',
                    data: {
                        labels: ['Belum Ada Data'],
                        datasets: [{
                            data: [1],
                            backgroundColor: ['#E2E8F0']
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: { legend: { display: false } }
                    }
                });
                return;
            }

            categoryChartInstance = new Chart(ctx, {
                type: 'doughnut',
                data: {
                    labels: labels,
                    datasets: [{
                        data: dataValues,
                        backgroundColor: backgroundColors,
                        borderWidth: 2,
                        borderColor: '#ffffff'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: {
                                boxWidth: 12,
                                font: {
                                    size: 11,
                                    weight: 'bold'
                                }
                            }
                        },
                        tooltip: {
                            callbacks: {
                                label: function(context) {
                                    return ` Total: ${formatRupiah(context.raw)}`;
                                }
                            }
                        }
                    },
                    cutout: '70%'
                }
            });
        }


        // Navigation and routing tab manager
        function switchTab(tabId) {
            state.activeTab = tabId;
            
            // Toggle active classes across tabs
            document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
            document.getElementById(`tab-${tabId}`).classList.remove('hidden');

            // Set active navigations states
            document.querySelectorAll('.nav-btn').forEach(btn => {
                btn.className = "nav-btn";
            });
            const activeBtn = document.getElementById(`nav-${tabId}`);
            if (activeBtn) {
                activeBtn.className = "nav-btn nav-btn-active";
            }

            // Adjust header metadata titles
            const pageTitle = document.getElementById('page-title');
            if (tabId === 'dashboard') pageTitle.innerText = 'Ringkasan Finansial';
            if (tabId === 'transactions') pageTitle.innerText = 'Pengelolaan Transaksi';
            if (tabId === 'categories') pageTitle.innerText = 'Pengaturan Kategori';
            if (tabId === 'whatsapp') pageTitle.innerText = 'Demo WhatsApp Bot';
            if (tabId === 'reports') pageTitle.innerText = 'Laporan Keuangan';

            // Close mobile sidebar if open
            if (window.innerWidth < 768) {
                sidebar.classList.add('hidden');
            }

            renderApp();
        }

        function toggleMobileSidebar() {
            sidebar.classList.toggle('hidden');
        }

        // WhatsApp simulator live messaging engine
        function sendWaMessage() {
            const input = document.getElementById('wa-message-input');
            const message = input.value;
            if (!message.trim()) return;

            const now = new Date();
            const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

            state.waChatHistory.push({
                sender: 'user',
                text: message,
                time: timeStr
            });

            input.value = '';
            renderApp();

            // Auto reply simulator loading trigger
            setTimeout(() => {
                processWaParser(message);
            }, 800);
        }

        function simulateWaMessage(presetText) {
            switchTab('whatsapp');
            document.getElementById('wa-message-input').value = presetText;
            sendWaMessage();
        }

        // SALDO MANAGEMENT
        function openSaldoModal() {
            document.getElementById('modal-saldo').classList.remove('hidden');
        }
        function closeSaldoModal() {
            document.getElementById('modal-saldo').classList.add('hidden');
            document.getElementById('saldo-form').reset();
        }
        function saveSaldo(e) {
            e.preventDefault();
            const amount = Number(document.getElementById('saldo-form-amount').value);
            const desc = document.getElementById('saldo-form-desc').value || 'Tambah Saldo Manual';

            if (!amount || amount <= 0) {
                showToast('Nominal harus lebih dari Rp 0', 'error');
                return;
            }

            const newTx = {
                id: `tx-${Date.now()}`,
                wallet_id: 'w-1',
                category_id: 'cat-6', // default to Investasi
                type: 'income',
                amount: amount,
                description: desc,
                transaction_date: new Date().toISOString().split('T')[0]
            };

            state.transactions.unshift(newTx);
            recalculateBalance();
            closeSaldoModal();
            renderApp();
            showToast(`Berhasil menambah saldo sebesar ${formatRupiah(amount)}`);
        }

        // TRANSACTION CRUD MODAL CONTROLLERS
        function openTransactionModal(editId = null) {
            const modal = document.getElementById('modal-transaction');
            const title = document.getElementById('tx-modal-title');
            const form = document.getElementById('tx-form');
            
            // Populate category selector options dynamically
            const catSelect = document.getElementById('tx-form-cat');
            catSelect.innerHTML = '';
            state.categories.forEach(c => {
                const opt = document.createElement('option');
                opt.value = c.id;
                opt.innerText = `${c.nama} (${c.type === 'income' ? '+' : '-'})`;
                catSelect.appendChild(opt);
            });

            if (editId) {
                state.editingTxId = editId;
                title.innerText = 'Edit Transaksi';
                const tx = state.transactions.find(t => t.id === editId);
                
                document.getElementById('tx-form-type').value = tx.type;
                document.getElementById('tx-form-cat').value = tx.category_id;
                document.getElementById('tx-form-amount').value = tx.amount;
                document.getElementById('tx-form-desc').value = tx.description;
                document.getElementById('tx-form-date').value = tx.transaction_date;
            } else {
                state.editingTxId = null;
                title.innerText = 'Tambah Transaksi';
                form.reset();
                document.getElementById('tx-form-date').value = new Date().toISOString().split('T')[0];
            }

            modal.classList.remove('hidden');
        }

        function closeTransactionModal() {
            document.getElementById('modal-transaction').classList.add('hidden');
            document.getElementById('tx-form').reset();
            state.editingTxId = null;
        }

        function saveTransaction(e) {
            e.preventDefault();
            const type = document.getElementById('tx-form-type').value;
            const category_id = document.getElementById('tx-form-cat').value;
            const amount = Number(document.getElementById('tx-form-amount').value);
            const description = document.getElementById('tx-form-desc').value;
            const transaction_date = document.getElementById('tx-form-date').value;

            if (state.editingTxId) {
                const txIndex = state.transactions.findIndex(t => t.id === state.editingTxId);
                if (txIndex > -1) {
                    state.transactions[txIndex] = {
                        ...state.transactions[txIndex],
                        type,
                        category_id,
                        amount,
                        description,
                        transaction_date
                    };
                    showToast('Transaksi berhasil diperbarui');
                }
            } else {
                const newTx = {
                    id: `tx-${Date.now()}`,
                    wallet_id: 'w-1',
                    category_id,
                    type,
                    amount,
                    description,
                    transaction_date
                };
                state.transactions.unshift(newTx);
                showToast('Transaksi baru berhasil ditambahkan');
            }

            recalculateBalance();
            closeTransactionModal();
            renderApp();
        }

        function deleteTransaction(id) {
            state.transactions = state.transactions.filter(t => t.id !== id);
            recalculateBalance();
            renderApp();
            showToast('Transaksi berhasil dihapus', 'info');
        }

        // CATEGORIES CRUD CONTROLLERS
        function openCategoryModal(editId = null) {
            const modal = document.getElementById('modal-category');
            const title = document.getElementById('cat-modal-title');
            const form = document.getElementById('cat-form');

            if (editId) {
                state.editingCatId = editId;
                title.innerText = 'Edit Kategori';
                const cat = state.categories.find(c => c.id === editId);
                document.getElementById('cat-form-name').value = cat.nama;
                document.getElementById('cat-form-type').value = cat.type;
                document.getElementById('cat-form-color').value = cat.color;
                document.getElementById('cat-form-color-hex').innerText = cat.color;
            } else {
                state.editingCatId = null;
                title.innerText = 'Tambah Kategori';
                form.reset();
                document.getElementById('cat-form-color').value = '#3B82F6';
                document.getElementById('cat-form-color-hex').innerText = '#3B82F6';
            }

            modal.classList.remove('hidden');
        }

        function closeCategoryModal() {
            document.getElementById('modal-category').classList.add('hidden');
            document.getElementById('cat-form').reset();
            state.editingCatId = null;
        }

        // Color picker live text hex binder
        document.getElementById('cat-form-color').addEventListener('input', function(e) {
            document.getElementById('cat-form-color-hex').innerText = e.target.value;
        });

        function saveCategory(e) {
            e.preventDefault();
            const nama = document.getElementById('cat-form-name').value;
            const type = document.getElementById('cat-form-type').value;
            const color = document.getElementById('cat-form-color').value;

            if (state.editingCatId) {
                const catIdx = state.categories.findIndex(c => c.id === state.editingCatId);
                if (catIdx > -1) {
                    state.categories[catIdx] = {
                        ...state.categories[catIdx],
                        nama,
                        type,
                        color
                    };
                    showToast('Kategori berhasil diperbarui');
                }
            } else {
                const newCat = {
                    id: `cat-${Date.now()}`,
                    nama,
                    type,
                    color
                };
                state.categories.push(newCat);
                showToast('Kategori baru berhasil ditambahkan');
            }

            closeCategoryModal();
            renderApp();
        }

        function deleteCategory(id) {
            // Prevent deletions if category is being actively used by a logged transaction
            const isUsed = state.transactions.some(t => t.category_id === id);
            if (isUsed) {
                showToast('Kategori tidak bisa dihapus karena masih digunakan oleh transaksi', 'error');
                return;
            }

            state.categories = state.categories.filter(c => c.id !== id);
            renderApp();
            showToast('Kategori berhasil dihapus', 'info');
        }

        // FILTER MANAGEMENT SYSTEM
        function applyFilters() {
            state.filter.search = document.getElementById('tx-search-input').value;
            state.filter.type = document.getElementById('tx-filter-type').value;
            state.filter.cat = document.getElementById('tx-filter-cat').value;
            state.filter.dateStart = document.getElementById('tx-filter-date-start').value;
            state.filter.dateEnd = document.getElementById('tx-filter-date-end').value;

            // Toggle show reset button status
            const isAnyFilterActive = state.filter.search || state.filter.type !== 'all' || state.filter.cat !== 'all' || state.filter.dateStart || state.filter.dateEnd;
            const btnReset = document.getElementById('btn-reset-filters');
            if (isAnyFilterActive) {
                btnReset.classList.remove('hidden');
            } else {
                btnReset.classList.add('hidden');
            }

            renderApp();
        }

        function resetFilters() {
            document.getElementById('tx-search-input').value = '';
            document.getElementById('tx-filter-type').value = 'all';
            document.getElementById('tx-filter-cat').value = 'all';
            document.getElementById('tx-filter-date-start').value = '';
            document.getElementById('tx-filter-date-end').value = '';
            
            state.filter = {
                search: '',
                type: 'all',
                cat: 'all',
                dateStart: '',
                dateEnd: ''
            };
            document.getElementById('btn-reset-filters').classList.add('hidden');
            renderApp();
        }

        // EXPORTS SIMULATIONS SYSTEM
        function triggerExport(format) {
            const container = document.getElementById('export-progress-container');
            const label = document.getElementById('export-progress-label');
            const bar = document.getElementById('export-progress-bar');

            container.classList.remove('hidden');
            let progress = 0;
            bar.style.width = '0%';
            label.innerText = '0%';

            const interval = setInterval(() => {
                progress += 25;
                bar.style.width = `${progress}%`;
                label.innerText = `${progress}%`;

                if (progress >= 100) {
                    clearInterval(interval);
                    setTimeout(() => {
                        container.classList.add('hidden');
                        showToast(`Laporan format ${format.toUpperCase()} berhasil diunduh!`);
                    }, 600);
                }
            }, 300);
        }

        // CORE UI POPULATOR COMPILER SYSTEM (REPLACE TEMPLATE DOM)
        function renderApp() {
            // Recalculate Balance
            recalculateBalance();

            // Populate dashboard quick aggregate labels
            document.getElementById('card-wallet-balance').innerText = formatRupiah(state.walletBalance);
            
            let totalIncome = 0;
            let totalExpense = 0;
            state.transactions.forEach(t => {
                if (t.type === 'income') totalIncome += Number(t.amount);
                else totalExpense += Number(t.amount);
            });

            document.getElementById('card-total-income').innerText = formatRupiah(totalIncome);
            document.getElementById('card-total-expense').innerText = formatRupiah(totalExpense);

            // Populate Filter categories selectors
            const filterCatSelect = document.getElementById('tx-filter-cat');
            if (filterCatSelect) {
                const currentVal = filterCatSelect.value || 'all';
                filterCatSelect.innerHTML = '<option value="all">Semua Kategori</option>';
                state.categories.forEach(c => {
                    const opt = document.createElement('option');
                    opt.value = c.id;
                    opt.innerText = c.nama;
                    filterCatSelect.appendChild(opt);
                });
                filterCatSelect.value = currentVal;
            }

            // 1. RENDER DASHBOARD RECENT TRANSACTIONS (Top 5)
            const recentContainer = document.getElementById('recent-transactions-list');
            if (recentContainer) {
                recentContainer.innerHTML = '';
                if (state.transactions.length === 0) {
                    recentContainer.innerHTML = '<div class="py-8 text-center text-slate-400 text-sm">Belum ada catatan aktivitas transaksi.</div>';
                } else {
                    state.transactions.slice(0, 5).map(tx => {
                        const cat = state.categories.find(c => c.id === tx.category_id);
                        const row = document.createElement('div');
                        row.className = "list-item-between";
                        row.innerHTML = `
                            <div class="flex items-center gap-3.5 min-w-0">
                                <div class="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${tx.type === 'income' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}">
                                    <i data-lucide="${tx.type === 'income' ? 'trending-up' : 'trending-down'}" class="w-5 h-5"></i>
                                </div>
                                <div class="min-w-0">
                                    <h5 class="font-bold text-slate-900 text-sm truncate">${tx.description}</h5>
                                    <div class="flex items-center gap-2 mt-0.5">
                                        <span class="text-[10px] font-bold px-2 py-0.5 rounded-full" style="background-color: ${cat?.color}15; color: ${cat?.color || '#cbd5e1'}">
                                            ${cat ? cat.nama : 'Lain-lain'}
                                        </span>
                                        <span class="text-slate-400 text-[10px]">${formatDateString(tx.transaction_date)}</span>
                                    </div>
                                </div>
                            </div>
                            <div class="text-right flex-shrink-0 ml-4">
                                <span class="font-black text-sm block ${tx.type === 'income' ? 'text-emerald-600' : 'text-slate-900'}">
                                    ${tx.type === 'income' ? '+' : '-'} ${formatRupiah(tx.amount)}
                                </span>
                            </div>
                        `;
                        recentContainer.appendChild(row);
                    });
                }
            }

            // 2. RENDER TRANSACTIONS TAB LIST (WITH ACTIVE FILTERED STATE LOGIC)
            const filteredTx = state.transactions.filter(t => {
                const matchesSearch = t.description.toLowerCase().includes(state.filter.search.toLowerCase());
                const matchesType = state.filter.type === 'all' || t.type === state.filter.type;
                const matchesCat = state.filter.cat === 'all' || t.category_id === state.filter.cat;
                
                let matchesDate = true;
                if (state.filter.dateStart) {
                    matchesDate = matchesDate && t.transaction_date >= state.filter.dateStart;
                }
                if (state.filter.dateEnd) {
                    matchesDate = matchesDate && t.transaction_date <= state.filter.dateEnd;
                }

                return matchesSearch && matchesType && matchesCat && matchesDate;
            });

            const txTableBody = document.getElementById('transactions-table-body');
            if (txTableBody) {
                txTableBody.innerHTML = '';
                if (filteredTx.length === 0) {
                    txTableBody.innerHTML = `
                        <tr>
                            <td colspan="5" class="text-center py-12 text-slate-400">
                                <i data-lucide="help-circle" class="mx-auto stroke-1 mb-2 text-slate-300 w-12 h-12"></i>
                                Tidak ada transaksi yang cocok dengan filter Anda.
                            </td>
                        </tr>
                    `;
                } else {
                    filteredTx.forEach(tx => {
                        const cat = state.categories.find(c => c.id === tx.category_id);
                        const row = document.createElement('tr');
                        row.className = "table-row-hover";
                        row.innerHTML = `
                            <td class="px-6 py-4 text-xs font-semibold text-slate-500">${formatDateString(tx.transaction_date)}</td>
                            <td class="px-6 py-4">
                                <div class="font-bold text-slate-900">${tx.description}</div>
                                <div class="mt-0.5">
                                    <span class="text-[10px] font-bold px-2 py-0.5 rounded-full" style="background-color: ${cat?.color}15; color: ${cat?.color || '#cbd5e1'}">
                                        ${cat ? cat.nama : 'Lain-lain'}
                                    </span>
                                </div>
                            </td>
                            <td class="px-6 py-4">
                                <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${tx.type === 'income' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}">
                                    <span class="w-1.5 h-1.5 rounded-full ${tx.type === 'income' ? 'bg-emerald-500' : 'bg-rose-500'}"></span>
                                    ${tx.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}
                                </span>
                            </td>
                            <td class="px-6 py-4 font-black text-right ${tx.type === 'income' ? 'text-emerald-600' : 'text-slate-900'}">
                                ${tx.type === 'income' ? '+' : '-'} ${formatRupiah(tx.amount)}
                            </td>
                            <td class="px-6 py-4 text-center">
                                <div class="flex items-center justify-center gap-2">
                                    <button onclick="openTransactionModal('${tx.id}')" class="p-1.5 hover:bg-indigo-50 text-indigo-600 rounded-lg transition-colors" title="Edit">
                                        <i data-lucide="edit-3" class="w-4 h-4"></i>
                                    </button>
                                    <button onclick="deleteTransaction('${tx.id}')" class="p-1.5 hover:bg-rose-50 text-rose-600 rounded-lg transition-colors" title="Hapus">
                                        <i data-lucide="trash-2" class="w-4 h-4"></i>
                                    </button>
                                </div>
                            </td>
                        `;
                        txTableBody.appendChild(row);
                    });
                }

                // Table footer labels counts update
                document.getElementById('transactions-table-footer').innerHTML = `
                    <span>Menampilkan ${filteredTx.length} dari ${state.transactions.length} total transaksi</span>
                `;
            }

            // 3. RENDER CATEGORIES TAB
            const categoriesGrid = document.getElementById('categories-grid');
            if (categoriesGrid) {
                categoriesGrid.innerHTML = '';
                state.categories.forEach(cat => {
                    const txCount = state.transactions.filter(t => t.category_id === cat.id).length;
                    const card = document.createElement('div');
                    card.className = "card-white space-y-4";
                    card.innerHTML = `
                        <div class="flex items-start justify-between">
                            <div class="flex items-center gap-3">
                                <span class="w-4 h-4 rounded-full flex-shrink-0" style="background-color: ${cat.color}"></span>
                                <div>
                                    <h4 class="font-extrabold text-slate-900 text-base">${cat.nama}</h4>
                                    <span class="text-[10px] text-slate-400 font-bold uppercase tracking-wide block mt-0.5">
                                        ${cat.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}
                                    </span>
                                </div>
                            </div>
                            
                            <div class="flex items-center gap-1">
                                <button onclick="openCategoryModal('${cat.id}')" class="p-1 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors">
                                    <i data-lucide="edit-3" class="w-4 h-4"></i>
                                </button>
                                <button onclick="deleteCategory('${cat.id}')" class="p-1 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors">
                                    <i data-lucide="trash-2" class="w-4 h-4"></i>
                                </button>
                            </div>
                        </div>

                        <div class="bg-slate-50 rounded-xl p-3 flex justify-between items-center text-xs text-slate-500">
                            <span>Transaksi Terkait:</span>
                            <span class="font-bold text-slate-800">${txCount} transaksi</span>
                        </div>
                    `;
                    categoriesGrid.appendChild(card);
                });
            }

            // 4. RENDER WHATSAPP LIVE SIMULATOR
            const waChatContainer = document.getElementById('whatsapp-chat-history');
            if (waChatContainer) {
                waChatContainer.innerHTML = '';
                state.waChatHistory.forEach(chat => {
                    const bubble = document.createElement('div');
                    const isBot = chat.sender === 'bot';
                    bubble.className = `wa-bubble ${isBot ? 'self-start' : 'self-end'}`;
                    bubble.innerHTML = `
                        <p class="whitespace-pre-line leading-relaxed font-medium">${chat.text}</p>
                        <div class="text-[9px] text-slate-400 text-right mt-1.5 flex items-center justify-end gap-1 font-semibold">
                            <span>${chat.time}</span>
                            <i data-lucide="check-check" class="${isBot ? 'text-emerald-500' : 'text-slate-500'} w-3 h-3"></i>
                        </div>
                    `;
                    waChatContainer.appendChild(bubble);
                });
                // Force scroll chat container bottom
                waChatContainer.scrollTop = waChatContainer.scrollHeight;
            }

            // Render WhatsApp systems log auditing table
            const waLogsContainer = document.getElementById('wa-system-logs');
            if (waLogsContainer) {
                waLogsContainer.innerHTML = '';
                state.waLogs.forEach(log => {
                    const block = document.createElement('div');
                    block.className = "log-block-item";
                    block.innerHTML = `
                        <div>
                            <span class="text-slate-400 block text-[10px]">${log.created_at}</span>
                            <span class="font-bold text-slate-800 block mt-0.5">Sender: ${log.sender}</span>
                            <span class="font-mono text-slate-600 mt-0.5 block bg-slate-50 p-1.5 rounded">${log.message}</span>
                        </div>
                        <span class="text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${log.status === 'success' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}">
                            ${log.status === 'success' ? 'SUKSES' : 'GAGAL'}
                        </span>
                    `;
                    waLogsContainer.appendChild(block);
                });
            }

            // 5. RENDER REPORTS PERIOD TAB
            document.getElementById('report-income-text').innerText = formatRupiah(totalIncome);
            document.getElementById('report-expense-text').innerText = formatRupiah(totalExpense);
            
            const netVal = totalIncome - totalExpense;
            const netLabel = document.getElementById('report-net-text');
            netLabel.innerText = formatRupiah(netVal);
            netLabel.className = `report-total-value ${netVal >= 0 ? 'text-success-bold' : 'text-danger-bold'}`;

            const reportsLogsContainer = document.getElementById('reports-transaction-logs');
            if (reportsLogsContainer) {
                reportsLogsContainer.innerHTML = '';
                state.transactions.forEach(tx => {
                    const row = document.createElement('div');
                    row.className = "report-log-item";
                    row.innerHTML = `
                        <div>
                            <span class="text-slate-400">${formatDateString(tx.transaction_date)}</span>
                            <p class="font-bold text-slate-800 mt-0.5">${tx.description}</p>
                        </div>
                        <span class="font-bold ${tx.type === 'income' ? 'text-emerald-600' : 'text-slate-800'}">
                            ${tx.type === 'income' ? '+' : '-'} ${formatRupiah(tx.amount)}
                        </span>
                    `;
                    reportsLogsContainer.appendChild(row);
                });
            }

            // Reinitialize Chart.js drawing
            updateCharts();

            // Re-render vector icons
            lucide.createIcons();
        }

        // START ON WINDOW INITIALIZATION EVENT HOOK
        window.onload = function() {
            // Apply authentication layout status sync
            syncAuthState();
        };