// ============= CUSTOM HOOK ANALOG (Module Pattern) =============
const useProductFilters = (function() {
    let filters = {
        searchTerm: '',
        category: '',
        minPrice: '',
        maxPrice: '',
        stockLevel: ''
    };

    let subscribers = [];

    function getFilters() { return { ...filters }; }
    function setFilter(key, value) { if (filters.hasOwnProperty(key)) { filters[key] = value; notifySubscribers(); } }
    function setAllFilters(newFilters) { filters = { ...filters, ...newFilters }; notifySubscribers(); }
    function resetFilters() { filters = { searchTerm: '', category: '', minPrice: '', maxPrice: '', stockLevel: '' }; notifySubscribers(); }
    function applyFiltersToProducts(products) {
        let filtered = [...products];
        if (filters.searchTerm.trim()) {
            const searchLower = filters.searchTerm.toLowerCase().trim();
            filtered = filtered.filter(p => p.name.toLowerCase().includes(searchLower) || p.category.toLowerCase().includes(searchLower) || (p.description && p.description.toLowerCase().includes(searchLower)));
        }
        if (filters.category) filtered = filtered.filter(p => p.category === filters.category);
        if (filters.minPrice !== '') filtered = filtered.filter(p => p.price >= parseFloat(filters.minPrice));
        if (filters.maxPrice !== '') filtered = filtered.filter(p => p.price <= parseFloat(filters.maxPrice));
        if (filters.stockLevel) {
            switch (filters.stockLevel) {
                case 'out': filtered = filtered.filter(p => p.stock === 0); break;
                case 'low': filtered = filtered.filter(p => p.stock > 0 && p.stock < 10); break;
                case 'medium': filtered = filtered.filter(p => p.stock >= 10 && p.stock < 50); break;
                case 'high': filtered = filtered.filter(p => p.stock >= 50); break;
            }
        }
        return filtered;
    }
    function hasActiveFilters() { return filters.searchTerm !== '' || filters.category !== '' || filters.minPrice !== '' || filters.maxPrice !== '' || filters.stockLevel !== ''; }
    function getActiveFiltersDescription() {
        const active = [];
        if (filters.searchTerm) active.push(`Search: "${filters.searchTerm}"`);
        if (filters.category) active.push(`Category: ${filters.category}`);
        if (filters.minPrice && filters.maxPrice) active.push(`Price: $${filters.minPrice} - $${filters.maxPrice}`);
        else if (filters.minPrice) active.push(`Price: ≥ $${filters.minPrice}`);
        else if (filters.maxPrice) active.push(`Price: ≤ $${filters.maxPrice}`);
        if (filters.stockLevel) {
            const stockLabels = { out: 'Out of Stock', low: 'Low Stock', medium: 'Medium Stock', high: 'High Stock' };
            active.push(`Stock: ${stockLabels[filters.stockLevel]}`);
        }
        return active;
    }
    function subscribe(callback) { subscribers.push(callback); return () => { subscribers = subscribers.filter(cb => cb !== callback); }; }
    function notifySubscribers() { subscribers.forEach(callback => callback(filters)); }

    return { getFilters, setFilter, setAllFilters, resetFilters, applyFiltersToProducts, hasActiveFilters, getActiveFiltersDescription, subscribe };
})();

// ============= SAFE localStorage HELPERS =============
function safeGetItem(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
}
function safeSetItem(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* ignore */ }
}

// ============= STATE MANAGEMENT =============
let state = {
    products: [],
    employees: [],
    productSortBy: 'id',
    productSortOrder: 'asc',
    productToDelete: null,
    productCurrentPage: 1,
    productItemsPerPage: 10
};

// Chart instances
let categoryChart = null;
let departmentChart = null;
let stockChart = null;
let currentCategoryChartType = 'bar';
let currentDepartmentChartType = 'bar';

// ============= INITIAL DATA =============
const initialProducts = [
    { id: 1, name: "Laptop", category: "Electronics", price: 999, stock: 15, description: "High-performance laptop with 16GB RAM and 512GB SSD" },
    { id: 2, name: "Mouse", category: "Electronics", price: 29, stock: 50, description: "Wireless ergonomic mouse with USB receiver" },
    { id: 3, name: "Desk", category: "Furniture", price: 199, stock: 10, description: "Spacious office desk with storage drawers" },
    { id: 4, name: "Chair", category: "Furniture", price: 149, stock: 8, description: "Ergonomic mesh office chair with lumbar support" },
    { id: 5, name: "Monitor", category: "Electronics", price: 299, stock: 12, description: "27-inch 4K UHD monitor with HDR" },
    { id: 6, name: "Keyboard", category: "Electronics", price: 79, stock: 25, description: "Mechanical keyboard with RGB backlight" },
    { id: 7, name: "Notebook", category: "Stationery", price: 5, stock: 100, description: "A5 ruled notebook, 100 pages" },
    { id: 8, name: "Pen", category: "Stationery", price: 2, stock: 200, description: "Smooth writing ballpoint pen, pack of 10" },
    { id: 9, name: "Desk Lamp", category: "Furniture", price: 45, stock: 30, description: "LED desk lamp with adjustable brightness" },
    { id: 10, name: "USB Cable", category: "Electronics", price: 12, stock: 150, description: "USB-C to USB-C charging cable, 6ft" },
    { id: 11, name: "Headphones", category: "Electronics", price: 89, stock: 20, description: "Noise-cancelling wireless headphones" },
    { id: 12, name: "Webcam", category: "Electronics", price: 79, stock: 15, description: "1080p HD webcam with microphone" },
    { id: 13, name: "Tablet", category: "Electronics", price: 399, stock: 7, description: "10-inch tablet with stylus support" },
    { id: 14, name: "Smartwatch", category: "Electronics", price: 249, stock: 12, description: "Fitness tracker with heart rate monitor" },
    { id: 15, name: "Printer", category: "Electronics", price: 159, stock: 5, description: "Wireless all-in-one printer" }
];

const initialEmployees = [
    { id: 1, name: "John Doe", position: "Manager", department: "Sales", email: "john.doe@company.com", status: "Active" },
    { id: 2, name: "Jane Smith", position: "Senior Developer", department: "IT", email: "jane.smith@company.com", status: "Active" },
    { id: 3, name: "Bob Johnson", position: "UI/UX Designer", department: "Marketing", email: "bob.johnson@company.com", status: "Inactive" },
    { id: 4, name: "Alice Williams", position: "HR Specialist", department: "HR", email: "alice.williams@company.com", status: "Active" },
    { id: 5, name: "Charlie Brown", position: "Financial Analyst", department: "Finance", email: "charlie.brown@company.com", status: "Active" },
    { id: 6, name: "Diana Prince", position: "Operations Manager", department: "Operations", email: "diana.prince@company.com", status: "Active" },
    { id: 7, name: "Edward Norton", position: "Junior Developer", department: "IT", email: "edward.norton@company.com", status: "Inactive" },
    { id: 8, name: "Fiona Gallagher", position: "Sales Representative", department: "Sales", email: "fiona.gallagher@company.com", status: "Active" }
];

// ============= LOAD DATA =============
function loadData() {
    const storedProducts = safeGetItem('products');
    state.products = storedProducts ? JSON.parse(storedProducts) : initialProducts;
    if (!storedProducts) safeSetItem('products', JSON.stringify(initialProducts));

    const storedEmployees = safeGetItem('employees');
    state.employees = storedEmployees ? JSON.parse(storedEmployees) : initialEmployees;
    if (!storedEmployees) safeSetItem('employees', JSON.stringify(initialEmployees));

    const savedProductItemsPerPage = safeGetItem('productItemsPerPage');
    if (savedProductItemsPerPage) {
        state.productItemsPerPage = parseInt(savedProductItemsPerPage);
        const itemsPerPageSelect = document.getElementById('itemsPerPage');
        if (itemsPerPageSelect) itemsPerPageSelect.value = state.productItemsPerPage;
    }

    const savedEmployeeItemsPerPage = safeGetItem('employeeItemsPerPage');
    if (savedEmployeeItemsPerPage) {
        employeeItemsPerPage = parseInt(savedEmployeeItemsPerPage);
        const empSelect = document.getElementById('employeeItemsPerPage');
        if (empSelect) empSelect.value = employeeItemsPerPage;
    }

    updateDashboard();
    renderAllCharts();
}

// ============= DASHBOARD ANALYTICS FUNCTIONS =============
function updateDashboard() {
    // Guard: не на дашборде — выходим
    if (!document.getElementById('totalProducts')) return;

    const totalProducts = state.products.length;
    const totalEmployees = state.employees.length;
    const categories = [...new Set(state.products.map(p => p.category))];
    const totalCategories = categories.length;

    const totalValue = state.products.reduce((sum, product) => sum + (product.price * product.stock), 0);
    const activeEmployees = state.employees.filter(emp => emp.status === 'Active').length;

    document.getElementById('totalProducts').textContent = totalProducts;
    document.getElementById('totalEmployees').textContent = totalEmployees;
    document.getElementById('totalCategories').textContent = totalCategories;
    document.getElementById('totalValue').textContent = `$${totalValue.toLocaleString()}`;
    const activeEl = document.getElementById('activeEmployees');
    if (activeEl) activeEl.textContent = activeEmployees;

    const lastUpdateEl = document.getElementById('lastUpdate');
    if (lastUpdateEl) {
        const now = new Date();
        lastUpdateEl.textContent = `Last updated: ${now.toLocaleTimeString()}`;
    }
}

// Chart 1: Products by Category
function getProductsByCategoryData() {
    const categoryCount = state.products.reduce((acc, product) => {
        acc[product.category] = (acc[product.category] || 0) + 1;
        return acc;
    }, {});

    const categories = Object.keys(categoryCount);
    const counts = categories.map(cat => categoryCount[cat]);
    const total = counts.reduce((sum, count) => sum + count, 0);
    const percentages = total > 0 ? counts.map(count => ((count / total) * 100).toFixed(1)) : counts.map(() => '0.0');

    return { categories, counts, percentages, total };
}

// Chart 2: Employees by Department
function getEmployeesByDepartmentData() {
    const departmentCount = state.employees.reduce((acc, employee) => {
        acc[employee.department] = (acc[employee.department] || 0) + 1;
        return acc;
    }, {});

    const departments = Object.keys(departmentCount);
    const counts = departments.map(dept => departmentCount[dept]);
    const activeByDept = departments.map(dept =>
        state.employees.filter(emp => emp.department === dept && emp.status === 'Active').length
    );

    return { departments, counts, activeByDept };
}

// Stock Distribution
function getStockDistributionData() {
    const outOfStock = state.products.filter(p => p.stock === 0).length;
    const lowStock = state.products.filter(p => p.stock > 0 && p.stock < 10).length;
    const mediumStock = state.products.filter(p => p.stock >= 10 && p.stock < 50).length;
    const highStock = state.products.filter(p => p.stock >= 50).length;

    return {
        labels: ['Out of Stock (0)', 'Low Stock (1-9)', 'Medium Stock (10-49)', 'High Stock (50+)'],
        data: [outOfStock, lowStock, mediumStock, highStock],
        colors: ['#ef4444', '#f59e0b', '#3b82f6', '#10b981']
    };
}

// Top 5 Products by Value
function getTopProducts() {
    const productsWithValue = state.products.map(product => ({
        ...product,
        totalValue: product.price * product.stock
    }));

    return productsWithValue
        .sort((a, b) => b.totalValue - a.totalValue)
        .slice(0, 5);
}

function renderTopProductsList() {
    const container = document.getElementById('topProductsList');
    if (!container) return;

    const topProducts = getTopProducts();

    if (topProducts.length === 0) {
        container.innerHTML = '<p class="text-gray-500 text-center">No products found</p>';
        return;
    }

    container.innerHTML = topProducts.map((product, index) => `
        <div class="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition">
            <div class="flex items-center space-x-3">
                <div class="w-8 h-8 rounded-full ${index === 0 ? 'bg-yellow-100' : index === 1 ? 'bg-gray-100' : index === 2 ? 'bg-orange-100' : 'bg-blue-100'} flex items-center justify-center">
                    <span class="font-bold ${index === 0 ? 'text-yellow-600' : index === 1 ? 'text-gray-600' : index === 2 ? 'text-orange-600' : 'text-blue-600'}">
                        ${index + 1}
                    </span>
                </div>
                <div>
                    <p class="font-medium text-gray-800">${escapeHtml(product.name)}</p>
                    <p class="text-xs text-gray-500">${escapeHtml(product.category)} | Stock: ${product.stock}</p>
                </div>
            </div>
            <div class="text-right">
                <p class="font-bold text-gray-800">$${product.totalValue.toLocaleString()}</p>
                <p class="text-xs text-gray-500">$${product.price} each</p>
            </div>
        </div>
    `).join('');
}

// ============= CHART RENDERING =============
function renderCategoryChart() {
    const canvas = document.getElementById('categoryChart');
    if (!canvas || typeof Chart === 'undefined') return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { categories, counts, percentages, total } = getProductsByCategoryData();

    if (categoryChart) categoryChart.destroy();

    const statsDiv = document.getElementById('categoryChartStats');
    if (statsDiv) {
        statsDiv.innerHTML = total > 0
            ? `Total: ${total} products across ${categories.length} categories | Most products: ${categories[counts.indexOf(Math.max(...counts))] || 'N/A'}`
            : 'No products yet';
    }

    if (currentCategoryChartType === 'bar') {
        categoryChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: categories,
                datasets: [{
                    label: 'Number of Products',
                    data: counts,
                    backgroundColor: 'rgba(59, 130, 246, 0.7)',
                    borderColor: 'rgb(59, 130, 246)',
                    borderWidth: 1,
                    borderRadius: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'top' },
                    tooltip: {
                        callbacks: {
                            afterBody: function(context) {
                                const index = context[0].dataIndex;
                                return `Percentage: ${percentages[index]}%`;
                            }
                        }
                    }
                },
                scales: {
                    y: { beginAtZero: true, ticks: { stepSize: 1 } }
                }
            }
        });
    } else {
        categoryChart = new Chart(ctx, {
            type: currentCategoryChartType,
            data: {
                labels: categories,
                datasets: [{
                    data: counts,
                    backgroundColor: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'],
                    borderWidth: 2,
                    borderColor: '#fff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'right' },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const label = context.label || '';
                                const value = context.raw || 0;
                                const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : '0.0';
                                return `${label}: ${value} products (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });
    }
}

function renderDepartmentChart() {
    const canvas = document.getElementById('departmentChart');
    if (!canvas || typeof Chart === 'undefined') return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { departments, counts, activeByDept } = getEmployeesByDepartmentData();
    const total = counts.reduce((sum, c) => sum + c, 0);

    if (departmentChart) departmentChart.destroy();

    const statsDiv = document.getElementById('departmentChartStats');
    if (statsDiv) {
        const largestDept = total > 0 ? departments[counts.indexOf(Math.max(...counts))] : null;
        statsDiv.innerHTML = `Total: ${total} employees across ${departments.length} departments | Largest: ${largestDept || 'N/A'}`;
    }

    if (currentDepartmentChartType === 'bar') {
        departmentChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: departments,
                datasets: [
                    {
                        label: 'Total Employees',
                        data: counts,
                        backgroundColor: 'rgba(16, 185, 129, 0.7)',
                        borderColor: 'rgb(16, 185, 129)',
                        borderWidth: 1,
                        borderRadius: 8
                    },
                    {
                        label: 'Active Employees',
                        data: activeByDept,
                        backgroundColor: 'rgba(59, 130, 246, 0.7)',
                        borderColor: 'rgb(59, 130, 246)',
                        borderWidth: 1,
                        borderRadius: 8
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'top' } },
                scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
            }
        });
    } else {
        departmentChart = new Chart(ctx, {
            type: currentDepartmentChartType,
            data: {
                labels: departments,
                datasets: [{
                    data: counts,
                    backgroundColor: ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'],
                    borderWidth: 2,
                    borderColor: '#fff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'right' },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const label = context.label || '';
                                const value = context.raw || 0;
                                const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : '0.0';
                                return `${label}: ${value} employees (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });
    }
}

function renderStockChart() {
    const canvas = document.getElementById('stockChart');
    if (!canvas || typeof Chart === 'undefined') return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { labels, data, colors } = getStockDistributionData();

    if (stockChart) stockChart.destroy();

    stockChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: colors,
                borderWidth: 2,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom' },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.raw || 0;
                            const total = data.reduce((a, b) => a + b, 0);
                            const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : '0.0';
                            return `${label}: ${value} products (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
}

function renderAllCharts() {
    renderCategoryChart();
    renderDepartmentChart();
    renderStockChart();
    renderTopProductsList();
}

function changeChartType(chartName, type) {
    if (chartName === 'category') {
        currentCategoryChartType = type;
        renderCategoryChart();
    } else if (chartName === 'department') {
        currentDepartmentChartType = type;
        renderDepartmentChart();
    }
}

function refreshDashboard() {
    updateDashboard();
    renderAllCharts();
    showNotification('Dashboard refreshed!', 'success');
}

// ============= PRODUCT FUNCTIONS =============
function getFilteredAndSortedProducts() {
    let filtered = useProductFilters.applyFiltersToProducts(state.products);
    return filtered.sort((a, b) => {
        let aVal = a[state.productSortBy];
        let bVal = b[state.productSortBy];
        if (typeof aVal === 'string') {
            aVal = aVal.toLowerCase();
            bVal = bVal.toLowerCase();
        }
        if (aVal < bVal) return state.productSortOrder === 'asc' ? -1 : 1;
        if (aVal > bVal) return state.productSortOrder === 'asc' ? 1 : -1;
        return 0;
    });
}

function getPaginatedProducts() {
    const sorted = getFilteredAndSortedProducts();
    const startIndex = (state.productCurrentPage - 1) * state.productItemsPerPage;
    return sorted.slice(startIndex, startIndex + state.productItemsPerPage);
}

function getProductTotalPages() {
    return Math.ceil(getFilteredAndSortedProducts().length / state.productItemsPerPage) || 1;
}

function sortProducts(sortField) {
    if (state.productSortBy === sortField) {
        state.productSortOrder = state.productSortOrder === 'asc' ? 'desc' : 'asc';
    } else {
        state.productSortBy = sortField;
        state.productSortOrder = 'asc';
    }
    state.productCurrentPage = 1;
    updateSortIcons();
    renderProductsTable();
}

function updateSortIcons() {
    const nameIcon = document.getElementById('nameSortIcon');
    const priceIcon = document.getElementById('priceSortIcon');
    if (nameIcon) {
        if (state.productSortBy === 'name') {
            nameIcon.innerHTML = state.productSortOrder === 'asc' ? '<i class="fas fa-arrow-up"></i>' : '<i class="fas fa-arrow-down"></i>';
        } else {
            nameIcon.innerHTML = '';
        }
    }
    if (priceIcon) {
        if (state.productSortBy === 'price') {
            priceIcon.innerHTML = state.productSortOrder === 'asc' ? '<i class="fas fa-arrow-up"></i>' : '<i class="fas fa-arrow-down"></i>';
        } else {
            priceIcon.innerHTML = '';
        }
    }
}

function renderProductsTable() {
    const tbody = document.getElementById('productsTable');
    if (!tbody) return;
    const emptyState = document.getElementById('emptyState');

    const paginatedProducts = getPaginatedProducts();
    const filteredCount = getFilteredAndSortedProducts().length;

    if (filteredCount === 0) {
        if (emptyState) emptyState.classList.remove('hidden');
        tbody.innerHTML = '';
        renderPagination();
        return;
    }
    if (emptyState) emptyState.classList.add('hidden');

    tbody.innerHTML = paginatedProducts.map(product => `
        <tr class="hover:bg-gray-50 transition">
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${product.id}</td>
            <td class="px-6 py-4"><div class="text-sm font-medium text-gray-900">${escapeHtml(product.name)}</div></td>
            <td class="px-6 py-4 whitespace-nowrap"><span class="px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-800">${escapeHtml(product.category)}</span></td>
            <td class="px-6 py-4 whitespace-nowrap"><span class="font-semibold text-gray-900">$${product.price.toFixed(2)}</span></td>
            <td class="px-6 py-4 whitespace-nowrap"><span class="px-2 py-1 text-xs rounded-full ${getStockBadgeClass(product.stock)}">${product.stock} units</span></td>
            <td class="px-6 py-4"><div class="text-sm text-gray-500 max-w-xs truncate">${product.description ? escapeHtml(product.description.substring(0, 60)) + (product.description.length > 60 ? '...' : '') : '-'}</div></td>
            <td class="px-6 py-4 whitespace-nowrap">
                <button onclick="openEditModal(${product.id})" class="text-blue-600 hover:text-blue-900 mr-3"><i class="fas fa-edit"></i></button>
                <button onclick="openDeleteModal(${product.id})" class="text-red-600 hover:text-red-900"><i class="fas fa-trash"></i></button>
            </td>
        </tr>
    `).join('');
    renderPagination();
}

function renderPagination() {
    const container = document.getElementById('paginationControls');
    const info = document.getElementById('paginationInfo');
    if (!container) return;

    const totalItems = getFilteredAndSortedProducts().length;
    const totalPages = getProductTotalPages();
    const startItem = totalItems === 0 ? 0 : (state.productCurrentPage - 1) * state.productItemsPerPage + 1;
    const endItem = Math.min(state.productCurrentPage * state.productItemsPerPage, totalItems);

    if (info) info.textContent = `Showing ${startItem} to ${endItem} of ${totalItems} entries`;
    if (totalPages <= 1) { container.innerHTML = ''; return; }

    let html = `<button onclick="changePage(${state.productCurrentPage - 1})" ${state.productCurrentPage === 1 ? 'disabled' : ''} class="px-3 py-1 border rounded-lg"><i class="fas fa-chevron-left"></i></button>`;
    for (let i = 1; i <= Math.min(5, totalPages); i++) {
        html += `<button onclick="changePage(${i})" class="px-3 py-1 border rounded-lg ${i === state.productCurrentPage ? 'bg-blue-600 text-white' : 'hover:bg-gray-100'}">${i}</button>`;
    }
    if (totalPages > 5) html += `<span class="px-2">...</span><button onclick="changePage(${totalPages})" class="px-3 py-1 border rounded-lg hover:bg-gray-100">${totalPages}</button>`;
    html += `<button onclick="changePage(${state.productCurrentPage + 1})" ${state.productCurrentPage === totalPages ? 'disabled' : ''} class="px-3 py-1 border rounded-lg"><i class="fas fa-chevron-right"></i></button>`;
    container.innerHTML = html;
}

function changePage(page) { const totalPages = getProductTotalPages(); if (page < 1 || page > totalPages) return; state.productCurrentPage = page; renderProductsTable(); }
function changeItemsPerPage() { const select = document.getElementById('itemsPerPage'); if (select) { state.productItemsPerPage = parseInt(select.value); state.productCurrentPage = 1; safeSetItem('productItemsPerPage', state.productItemsPerPage); renderProductsTable(); } }

// ============= EMPLOYEE FUNCTIONS =============
let employeeSearchTerm = '', employeeStatusFilter = '', employeeSortBy = 'id', employeeSortOrder = 'asc', employeeCurrentPage = 1, employeeItemsPerPage = 10, employeeToDelete = null;

function filterEmployees() {
    let filtered = [...state.employees];
    if (employeeSearchTerm.trim()) {
        const searchLower = employeeSearchTerm.toLowerCase().trim();
        filtered = filtered.filter(emp => emp.name.toLowerCase().includes(searchLower) || emp.position.toLowerCase().includes(searchLower) || emp.department.toLowerCase().includes(searchLower) || emp.email.toLowerCase().includes(searchLower));
    }
    if (employeeStatusFilter) filtered = filtered.filter(emp => emp.status === employeeStatusFilter);
    return filtered;
}

function getFilteredAndSortedEmployees() {
    let filtered = filterEmployees();
    return filtered.sort((a, b) => {
        let aVal = a[employeeSortBy], bVal = b[employeeSortBy];
        if (typeof aVal === 'string') { aVal = aVal.toLowerCase(); bVal = bVal.toLowerCase(); }
        if (aVal < bVal) return employeeSortOrder === 'asc' ? -1 : 1;
        if (aVal > bVal) return employeeSortOrder === 'asc' ? 1 : -1;
        return 0;
    });
}

function getPaginatedEmployees() {
    const sorted = getFilteredAndSortedEmployees();
    const startIndex = (employeeCurrentPage - 1) * employeeItemsPerPage;
    return sorted.slice(startIndex, startIndex + employeeItemsPerPage);
}

function getEmployeeTotalPages() { return Math.ceil(getFilteredAndSortedEmployees().length / employeeItemsPerPage) || 1; }
function sortEmployees(sortField) { if (employeeSortBy === sortField) employeeSortOrder = employeeSortOrder === 'asc' ? 'desc' : 'asc'; else { employeeSortBy = sortField; employeeSortOrder = 'asc'; } employeeCurrentPage = 1; updateEmployeeSortIcons(); renderEmployeesTable(); }
function updateEmployeeSortIcons() { const icon = document.getElementById('employeeNameSortIcon'); if (icon) icon.innerHTML = employeeSortBy === 'name' ? (employeeSortOrder === 'asc' ? '<i class="fas fa-arrow-up"></i>' : '<i class="fas fa-arrow-down"></i>') : ''; }

function renderEmployeesTable() {
    const tbody = document.getElementById('employeesTable');
    if (!tbody) return;
    const emptyState = document.getElementById('employeeEmptyState');
    const paginatedEmployees = getPaginatedEmployees(), filteredCount = getFilteredAndSortedEmployees().length;
    if (filteredCount === 0) { if (emptyState) emptyState.classList.remove('hidden'); tbody.innerHTML = ''; renderEmployeePagination(); return; }
    if (emptyState) emptyState.classList.add('hidden');
    tbody.innerHTML = paginatedEmployees.map(emp => `<tr class="hover:bg-gray-50"><td class="px-6 py-4">${emp.id}</td><td class="px-6 py-4 font-medium">${escapeHtml(emp.name)}</td><td class="px-6 py-4">${escapeHtml(emp.position)}</td><td class="px-6 py-4"><span class="px-2 py-1 text-xs rounded-full bg-purple-100 text-purple-800">${escapeHtml(emp.department)}</span></td><td class="px-6 py-4">${emp.email}</td><td class="px-6 py-4"><span class="px-2 py-1 text-xs rounded-full ${emp.status === 'Active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}">${emp.status}</span></td><td class="px-6 py-4"><button onclick="openEditEmployeeModal(${emp.id})" class="text-blue-600 mr-3"><i class="fas fa-edit"></i></button><button onclick="openDeleteEmployeeModal(${emp.id})" class="text-red-600"><i class="fas fa-trash"></i></button></td></tr>`).join('');
    renderEmployeePagination();
}

function renderEmployeePagination() {
    const container = document.getElementById('employeePaginationControls');
    const info = document.getElementById('employeePaginationInfo');
    if (!container) return;
    const totalItems = getFilteredAndSortedEmployees().length, totalPages = getEmployeeTotalPages();
    const startItem = totalItems === 0 ? 0 : (employeeCurrentPage - 1) * employeeItemsPerPage + 1, endItem = Math.min(employeeCurrentPage * employeeItemsPerPage, totalItems);
    if (info) info.textContent = `Showing ${startItem} to ${endItem} of ${totalItems} entries`;
    if (totalPages <= 1) { container.innerHTML = ''; return; }
    let html = `<button onclick="changeEmployeePage(${employeeCurrentPage - 1})" ${employeeCurrentPage === 1 ? 'disabled' : ''} class="px-3 py-1 border rounded-lg"><i class="fas fa-chevron-left"></i></button>`;
    for (let i = 1; i <= Math.min(5, totalPages); i++) html += `<button onclick="changeEmployeePage(${i})" class="px-3 py-1 border rounded-lg ${i === employeeCurrentPage ? 'bg-blue-600 text-white' : 'hover:bg-gray-100'}">${i}</button>`;
    if (totalPages > 5) html += `<span class="px-2">...</span><button onclick="changeEmployeePage(${totalPages})" class="px-3 py-1 border rounded-lg">${totalPages}</button>`;
    html += `<button onclick="changeEmployeePage(${employeeCurrentPage + 1})" ${employeeCurrentPage === totalPages ? 'disabled' : ''} class="px-3 py-1 border rounded-lg"><i class="fas fa-chevron-right"></i></button>`;
    container.innerHTML = html;
}

function changeEmployeePage(page) { const totalPages = getEmployeeTotalPages(); if (page < 1 || page > totalPages) return; employeeCurrentPage = page; renderEmployeesTable(); }
function changeEmployeeItemsPerPage() { const select = document.getElementById('employeeItemsPerPage'); if (select) { employeeItemsPerPage = parseInt(select.value); employeeCurrentPage = 1; safeSetItem('employeeItemsPerPage', employeeItemsPerPage); renderEmployeesTable(); } }

function setupEmployeeListeners() {
    const searchInput = document.getElementById('employeeSearchInput');
    if (searchInput) searchInput.addEventListener('input', (e) => { employeeSearchTerm = e.target.value; employeeCurrentPage = 1; renderEmployeesTable(); });
    const statusFilter = document.getElementById('statusFilter');
    if (statusFilter) statusFilter.addEventListener('change', (e) => { employeeStatusFilter = e.target.value; employeeCurrentPage = 1; renderEmployeesTable(); });
}

// ============= PRODUCT CRUD =============
function openProductModal() {
    const t = document.getElementById('modalTitle'); if (t) t.textContent = 'Add New Product';
    const b = document.getElementById('submitBtnText'); if (b) b.textContent = 'Add Product';
    const idEl = document.getElementById('productId'); if (idEl) idEl.value = '';
    const form = document.getElementById('productForm'); if (form) form.reset();
    openModal('productModal');
}
function openEditModal(productId) {
    const product = state.products.find(p => p.id === productId);
    if (!product) return;
    const t = document.getElementById('modalTitle'); if (t) t.textContent = 'Edit Product';
    const b = document.getElementById('submitBtnText'); if (b) b.textContent = 'Update Product';
    const idEl = document.getElementById('productId'); if (idEl) idEl.value = product.id;
    const n = document.getElementById('prodName'); if (n) n.value = product.name;
    const c = document.getElementById('prodCategory'); if (c) c.value = product.category;
    const p = document.getElementById('prodPrice'); if (p) p.value = product.price;
    const s = document.getElementById('prodStock'); if (s) s.value = product.stock;
    const d = document.getElementById('prodDescription'); if (d) d.value = product.description || '';
    openModal('productModal');
}
function openDeleteModal(productId) {
    const product = state.products.find(p => p.id === productId);
    if (!product) return;
    state.productToDelete = productId;
    const msg = document.getElementById('deleteMessage'); if (msg) msg.textContent = `Delete "${product.name}"?`;
    openModal('deleteModal');
}
function confirmDelete() {
    if (state.productToDelete) {
        state.products = state.products.filter(p => p.id !== state.productToDelete);
        safeSetItem('products', JSON.stringify(state.products));
        const totalPages = getProductTotalPages();
        if (state.productCurrentPage > totalPages && totalPages > 0) state.productCurrentPage = totalPages;
        renderProductsTable();
        updateDashboard();
        renderAllCharts();
        showNotification('Product deleted!', 'error');
        closeModal('deleteModal');
        state.productToDelete = null;
    }
}

const productFormEl = document.getElementById('productForm');
if (productFormEl) {
    productFormEl.addEventListener('submit', function(e) {
        e.preventDefault();
        const productId = document.getElementById('productId').value;
        const productData = {
            name: document.getElementById('prodName').value,
            category: document.getElementById('prodCategory').value,
            price: parseFloat(document.getElementById('prodPrice').value),
            stock: parseInt(document.getElementById('prodStock').value),
            description: document.getElementById('prodDescription').value || ''
        };
        if (productId) {
            const index = state.products.findIndex(p => p.id === parseInt(productId));
            if (index !== -1) { state.products[index] = { ...state.products[index], ...productData }; showNotification('Product updated!', 'success'); }
        } else {
            const newId = Math.max(...state.products.map(p => p.id), 0) + 1;
            state.products.push({ id: newId, ...productData });
            showNotification('Product added!', 'success');
        }
        safeSetItem('products', JSON.stringify(state.products));
        updateDashboard();
        renderAllCharts();
        renderProductsTable();
        closeModal('productModal');
    });
}

// ============= EMPLOYEE CRUD =============
function openEmployeeModal() {
    const t = document.getElementById('employeeModalTitle'); if (t) t.textContent = 'Add New Employee';
    const b = document.getElementById('employeeSubmitBtnText'); if (b) b.textContent = 'Save Employee';
    const idEl = document.getElementById('employeeId'); if (idEl) idEl.value = '';
    const form = document.getElementById('employeeForm'); if (form) form.reset();
    openModal('employeeModal');
}
function openEditEmployeeModal(employeeId) {
    const emp = state.employees.find(e => e.id === employeeId);
    if (!emp) return;
    const t = document.getElementById('employeeModalTitle'); if (t) t.textContent = 'Edit Employee';
    const b = document.getElementById('employeeSubmitBtnText'); if (b) b.textContent = 'Update Employee';
    const idEl = document.getElementById('employeeId'); if (idEl) idEl.value = emp.id;
    const n = document.getElementById('empName'); if (n) n.value = emp.name;
    const p = document.getElementById('empPosition'); if (p) p.value = emp.position;
    const d = document.getElementById('empDepartment'); if (d) d.value = emp.department;
    const e = document.getElementById('empEmail'); if (e) e.value = emp.email;
    const s = document.getElementById('empStatus'); if (s) s.value = emp.status;
    openModal('employeeModal');
}
function openDeleteEmployeeModal(employeeId) {
    const emp = state.employees.find(e => e.id === employeeId);
    if (!emp) return;
    employeeToDelete = employeeId;
    const msg = document.getElementById('deleteEmployeeMessage'); if (msg) msg.textContent = `Delete "${emp.name}"?`;
    openModal('deleteEmployeeModal');
}
function confirmDeleteEmployee() {
    if (employeeToDelete) {
        state.employees = state.employees.filter(e => e.id !== employeeToDelete);
        safeSetItem('employees', JSON.stringify(state.employees));
        const totalPages = getEmployeeTotalPages();
        if (employeeCurrentPage > totalPages && totalPages > 0) employeeCurrentPage = totalPages;
        renderEmployeesTable();
        updateDashboard();
        renderAllCharts();
        showNotification('Employee deleted!', 'error');
        closeModal('deleteEmployeeModal');
        employeeToDelete = null;
    }
}

const employeeFormEl = document.getElementById('employeeForm');
if (employeeFormEl) {
    employeeFormEl.addEventListener('submit', function(e) {
        e.preventDefault();
        const employeeId = document.getElementById('employeeId').value;
        const employeeData = {
            name: document.getElementById('empName').value,
            position: document.getElementById('empPosition').value,
            department: document.getElementById('empDepartment').value,
            email: document.getElementById('empEmail').value,
            status: document.getElementById('empStatus').value
        };
        if (employeeId) {
            const index = state.employees.findIndex(e => e.id === parseInt(employeeId));
            if (index !== -1) { state.employees[index] = { ...state.employees[index], ...employeeData }; showNotification('Employee updated!', 'success'); }
        } else {
            const newId = Math.max(...state.employees.map(e => e.id), 0) + 1;
            state.employees.push({ id: newId, ...employeeData });
            showNotification('Employee added!', 'success');
        }
        safeSetItem('employees', JSON.stringify(state.employees));
        updateDashboard();
        renderAllCharts();
        renderEmployeesTable();
        closeModal('employeeModal');
    });
}

// ============= HELPER FUNCTIONS =============
function getStockBadgeClass(stock) {
    if (stock === 0) return 'bg-gray-100 text-gray-800';
    if (stock < 10) return 'bg-red-100 text-red-800';
    if (stock < 50) return 'bg-yellow-100 text-yellow-800';
    return 'bg-green-100 text-green-800';
}

function escapeHtml(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function openModal(modalId) { const modal = document.getElementById(modalId); if (modal) { modal.classList.remove('hidden'); modal.classList.add('flex'); } }
function closeModal(modalId) { const modal = document.getElementById(modalId); if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); } }

function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.className = `fixed top-20 right-6 z-50 px-4 py-3 rounded-lg shadow-lg transform transition-all duration-300 ${type === 'success' ? 'bg-green-500' : type === 'error' ? 'bg-red-500' : 'bg-blue-500'} text-white`;
    notification.innerHTML = `<div class="flex items-center"><i class="fas ${type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle'} mr-2"></i><span>${escapeHtml(message)}</span></div>`;
    document.body.appendChild(notification);
    setTimeout(() => notification.style.transform = 'translateX(0)', 10);
    setTimeout(() => { notification.style.transform = 'translateX(400px)'; setTimeout(() => notification.remove(), 300); }, 3000);
}

// ============= INITIALIZATION =============
document.addEventListener('DOMContentLoaded', () => {
    loadData();

    // Employees page
    if (document.getElementById('employeesTable')) {
        setupEmployeeListeners();
        updateEmployeeSortIcons();
        renderEmployeesTable();
    }

    // Products page
    if (document.getElementById('productsTable')) {
        updateSortIcons();
        renderProductsTable();
    }

    // Dashboard page
    if (document.getElementById('categoryChart')) {
        renderAllCharts();
    }

    console.log('Dashboard initialized!');
});
