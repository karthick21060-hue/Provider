// Initialize the app
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

let itemCounter = 0;

function initializeApp() {
    // Set default date to today in DD/MM/YYYY format
    const today = formatDateDDMMYYYY(new Date());
    document.getElementById('invoiceDate').value = today;
    
    // Set default time to current time
    const now = new Date();
    const timeString = now.toTimeString().slice(0, 5);
    document.getElementById('invoiceTime').value = timeString;
    
    // Generate default invoice number
    generateInvoiceNumber();
    
    // Event listeners
    document.getElementById('btnNew').addEventListener('click', handleNew);
    document.getElementById('btnSave').addEventListener('click', handleSave);
    document.getElementById('btnLoad').addEventListener('click', handleLoad);
    document.getElementById('btnPrint').addEventListener('click', handlePrint);
    document.getElementById('btnExport').addEventListener('click', handleExport);
    document.getElementById('btnImport').addEventListener('click', () => {
        document.getElementById('fileImport').click();
    });
    document.getElementById('fileImport').addEventListener('change', handleImport);
    document.getElementById('addRow').addEventListener('click', addItemRow);
    document.getElementById('docType').addEventListener('change', updateDocTitle);
    
    // Date input formatting
    document.getElementById('invoiceDate').addEventListener('input', formatDateInput);
    document.getElementById('invoiceDate').addEventListener('blur', validateDate);
    
    // Tax calculation listeners
    document.getElementById('cgstPct').addEventListener('input', calculateTotals);
    document.getElementById('sgstPct').addEventListener('input', calculateTotals);
    
    // Load saved data if available
    loadFromLocalStorage();
    
    // Add initial row
    addItemRow();
}

function formatDateDDMMYYYY(date) {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
}

function formatDateInput(event) {
    let value = event.target.value.replace(/\D/g, ''); // Remove non-digits
    if (value.length >= 2) {
        value = value.slice(0, 2) + '/' + value.slice(2);
    }
    if (value.length >= 5) {
        value = value.slice(0, 5) + '/' + value.slice(5, 9);
    }
    event.target.value = value;
}

function validateDate(event) {
    const value = event.target.value;
    const dateRegex = /^(\d{2})\/(\d{2})\/(\d{4})$/;
    const match = value.match(dateRegex);
    
    if (!match) {
        if (value) {
            alert('Please enter date in DD/MM/YYYY format');
            event.target.value = formatDateDDMMYYYY(new Date());
        }
        return;
    }
    
    const day = parseInt(match[1], 10);
    const month = parseInt(match[2], 10);
    const year = parseInt(match[3], 10);
    
    if (month < 1 || month > 12 || day < 1 || day > 31) {
        alert('Invalid date. Please enter a valid date in DD/MM/YYYY format');
        event.target.value = formatDateDDMMYYYY(new Date());
        return;
    }
    
    const date = new Date(year, month - 1, day);
    if (date.getDate() !== day || date.getMonth() !== month - 1 || date.getFullYear() !== year) {
        alert('Invalid date. Please enter a valid date in DD/MM/YYYY format');
        event.target.value = formatDateDDMMYYYY(new Date());
    }
}

function generateInvoiceNumber() {
    const invoiceNoInput = document.getElementById('invoiceNo');
    if (!invoiceNoInput.value) {
        const date = new Date();
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        invoiceNoInput.value = `INV-${year}${month}${day}-001`;
    }
}

function updateDocTitle() {
    const docType = document.getElementById('docType').value;
    const docTitle = document.getElementById('docTitle');
    docTitle.textContent = docType === 'invoice' ? 'Tax Invoice' : 'Quotation';
}

function addItemRow() {
    itemCounter++;
    const tbody = document.getElementById('itemsBody');
    const row = document.createElement('tr');
    row.dataset.itemId = itemCounter;
    
    row.innerHTML = `
        <td>${itemCounter}</td>
        <td><input type="text" class="item-desc" placeholder="Item description" /></td>
        <td>
            <select class="item-type">
                <option value="goods">Goods</option>
                <option value="service">Service</option>
            </select>
        </td>
        <td><input type="number" class="item-qty" min="0" step="0.01" value="1" /></td>
        <td><input type="number" class="item-rate" min="0" step="0.01" value="0" /></td>
        <td class="item-amount">0</td>
        <td><button class="btn-remove" onclick="removeItemRow(this)">×</button></td>
    `;
    
    tbody.appendChild(row);
    
    // Add event listeners for calculation
    const qtyInput = row.querySelector('.item-qty');
    const rateInput = row.querySelector('.item-rate');
    
    qtyInput.addEventListener('input', calculateRowTotal);
    rateInput.addEventListener('input', calculateRowTotal);
    
    // Update serial numbers
    updateSerialNumbers();
}

function removeItemRow(button) {
    const row = button.closest('tr');
    row.remove();
    updateSerialNumbers();
    calculateTotals();
}

function updateSerialNumbers() {
    const rows = document.querySelectorAll('#itemsBody tr');
    rows.forEach((row, index) => {
        row.querySelector('td:first-child').textContent = index + 1;
    });
    itemCounter = rows.length;
}

function calculateRowTotal(event) {
    const row = event.target.closest('tr');
    const qty = parseFloat(row.querySelector('.item-qty').value) || 0;
    const rate = parseFloat(row.querySelector('.item-rate').value) || 0;
    const amount = qty * rate;
    
    row.querySelector('.item-amount').textContent = amount.toFixed(2);
    calculateTotals();
}

function calculateTotals() {
    const rows = document.querySelectorAll('#itemsBody tr');
    let subTotal = 0;
    
    rows.forEach(row => {
        const amount = parseFloat(row.querySelector('.item-amount').textContent) || 0;
        subTotal += amount;
    });
    
    const cgstPct = parseFloat(document.getElementById('cgstPct').value) || 0;
    const sgstPct = parseFloat(document.getElementById('sgstPct').value) || 0;
    
    const cgstAmt = (subTotal * cgstPct) / 100;
    const sgstAmt = (subTotal * sgstPct) / 100;
    
    const totalBeforeRound = subTotal + cgstAmt + sgstAmt;
    const roundOff = Math.round(totalBeforeRound) - totalBeforeRound;
    const grandTotal = Math.round(totalBeforeRound);
    
    document.getElementById('subTotal').textContent = subTotal.toFixed(2);
    document.getElementById('cgstAmt').textContent = cgstAmt.toFixed(2);
    document.getElementById('sgstAmt').textContent = sgstAmt.toFixed(2);
    document.getElementById('roundOff').textContent = roundOff.toFixed(2);
    document.getElementById('grandTotal').textContent = grandTotal.toFixed(2);
}

function handleNew() {
    if (confirm('Create a new invoice? All unsaved data will be lost.')) {
        // Reset form
        document.getElementById('partyName').value = '';
        document.getElementById('invoiceNo').value = '';
        document.getElementById('customerBlock').value = '';
        document.getElementById('shipBlock').value = '';
        document.getElementById('notes').value = '';
        
        // Reset date
        const today = formatDateDDMMYYYY(new Date());
        document.getElementById('invoiceDate').value = today;
        
        const now = new Date();
        document.getElementById('invoiceTime').value = now.toTimeString().slice(0, 5);
        
        // Generate new invoice number
        generateInvoiceNumber();
        
        // Clear items
        document.getElementById('itemsBody').innerHTML = '';
        itemCounter = 0;
        addItemRow();
        
        // Reset totals
        calculateTotals();
        
        // Clear localStorage
        localStorage.removeItem('invoiceData');
    }
}

function handleSave() {
    const data = collectFormData();
    localStorage.setItem('invoiceData', JSON.stringify(data));
    alert('Invoice saved successfully!');
}

function handleLoad() {
    const saved = localStorage.getItem('invoiceData');
    if (saved) {
        if (confirm('Load saved invoice? Current data will be replaced.')) {
            const data = JSON.parse(saved);
            populateForm(data);
            alert('Invoice loaded successfully!');
        }
    } else {
        alert('No saved invoice found.');
    }
}

function handlePrint() {
    // Mark empty fields before printing
    markEmptyFields();
    window.print();
    // Restore after printing (using setTimeout to ensure print dialog is shown)
    setTimeout(() => {
        unmarkEmptyFields();
    }, 100);
}

function markEmptyFields() {
    // Mark empty text inputs
    document.querySelectorAll('input[type="text"]').forEach(input => {
        if (!input.value || input.value.trim() === '') {
            input.classList.add('empty-field');
        }
    });
    
    // Mark empty number inputs (with value 0 or empty)
    document.querySelectorAll('input[type="number"]').forEach(input => {
        if (!input.value || input.value === '0' || parseFloat(input.value) === 0) {
            input.classList.add('empty-field');
        }
    });
    
    // Mark empty textareas
    document.querySelectorAll('textarea').forEach(textarea => {
        if (!textarea.value || textarea.value.trim() === '') {
            textarea.classList.add('empty-field');
        }
    });
    
    // Mark empty select elements (check if value is empty or default)
    document.querySelectorAll('select').forEach(select => {
        if (!select.value || select.value.trim() === '') {
            select.classList.add('empty-field');
        }
    });
    
    // Hide labels for empty fields in doc-meta
    document.querySelectorAll('.doc-meta label').forEach(label => {
        const input = label.querySelector('input, select');
        if (input && input.classList.contains('empty-field')) {
            label.classList.add('empty-field');
        }
    });
    
    // Hide ship-to section if empty
    const shipBlock = document.getElementById('shipBlock');
    if (shipBlock && (!shipBlock.value || shipBlock.value.trim() === '')) {
        document.querySelector('.ship-to')?.classList.add('empty-field');
    }
    
    // Hide table rows with all empty inputs
    document.querySelectorAll('#itemsBody tr').forEach(row => {
        const desc = row.querySelector('.item-desc')?.value || '';
        const qty = parseFloat(row.querySelector('.item-qty')?.value) || 0;
        const rate = parseFloat(row.querySelector('.item-rate')?.value) || 0;
        if (!desc.trim() && qty === 0 && rate === 0) {
            row.classList.add('empty-field');
        }
    });
}

function unmarkEmptyFields() {
    document.querySelectorAll('.empty-field').forEach(el => {
        el.classList.remove('empty-field');
    });
}

function handleExport() {
    const data = collectFormData();
    const jsonStr = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `invoice-${data.invoiceNo || 'export'}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function handleImport(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = JSON.parse(e.target.result);
            if (confirm('Import invoice data? Current data will be replaced.')) {
                populateForm(data);
                alert('Invoice imported successfully!');
            }
        } catch (error) {
            alert('Error importing file: Invalid JSON format.');
        }
    };
    reader.readAsText(file);
    event.target.value = ''; // Reset file input
}

function collectFormData() {
    const items = [];
    document.querySelectorAll('#itemsBody tr').forEach(row => {
        items.push({
            description: row.querySelector('.item-desc').value,
            type: row.querySelector('.item-type').value,
            quantity: parseFloat(row.querySelector('.item-qty').value) || 0,
            rate: parseFloat(row.querySelector('.item-rate').value) || 0,
            amount: parseFloat(row.querySelector('.item-amount').textContent) || 0
        });
    });
    
    return {
        docType: document.getElementById('docType').value,
        partyName: document.getElementById('partyName').value,
        invoiceNo: document.getElementById('invoiceNo').value,
        invoiceDate: document.getElementById('invoiceDate').value,
        invoiceTime: document.getElementById('invoiceTime').value,
        customerBlock: document.getElementById('customerBlock').value,
        shipBlock: document.getElementById('shipBlock').value,
        items: items,
        notes: document.getElementById('notes').value,
        cgstPct: parseFloat(document.getElementById('cgstPct').value) || 0,
        sgstPct: parseFloat(document.getElementById('sgstPct').value) || 0,
        subTotal: parseFloat(document.getElementById('subTotal').textContent) || 0,
        cgstAmt: parseFloat(document.getElementById('cgstAmt').textContent) || 0,
        sgstAmt: parseFloat(document.getElementById('sgstAmt').textContent) || 0,
        roundOff: parseFloat(document.getElementById('roundOff').textContent) || 0,
        grandTotal: parseFloat(document.getElementById('grandTotal').textContent) || 0
    };
}

function populateForm(data) {
    if (data.docType) document.getElementById('docType').value = data.docType;
    updateDocTitle();
    if (data.partyName) document.getElementById('partyName').value = data.partyName;
    if (data.invoiceNo) document.getElementById('invoiceNo').value = data.invoiceNo;
    if (data.invoiceDate) {
        // Convert YYYY-MM-DD to DD/MM/YYYY if needed, otherwise use as is
        let dateValue = data.invoiceDate;
        if (dateValue.match(/^\d{4}-\d{2}-\d{2}$/)) {
            const parts = dateValue.split('-');
            dateValue = `${parts[2]}/${parts[1]}/${parts[0]}`;
        }
        document.getElementById('invoiceDate').value = dateValue;
    }
    if (data.invoiceTime) document.getElementById('invoiceTime').value = data.invoiceTime;
    if (data.customerBlock) document.getElementById('customerBlock').value = data.customerBlock;
    if (data.shipBlock) document.getElementById('shipBlock').value = data.shipBlock;
    if (data.notes) document.getElementById('notes').value = data.notes;
    if (data.cgstPct) document.getElementById('cgstPct').value = data.cgstPct;
    if (data.sgstPct) document.getElementById('sgstPct').value = data.sgstPct;
    
    // Clear and repopulate items
    document.getElementById('itemsBody').innerHTML = '';
    itemCounter = 0;
    
    if (data.items && data.items.length > 0) {
        data.items.forEach(item => {
            itemCounter++;
            const tbody = document.getElementById('itemsBody');
            const row = document.createElement('tr');
            row.dataset.itemId = itemCounter;
            
            row.innerHTML = `
                <td>${itemCounter}</td>
                <td><input type="text" class="item-desc" placeholder="Item description" value="${escapeHtml(item.description || '')}" /></td>
                <td>
                    <select class="item-type">
                        <option value="goods" ${item.type === 'goods' ? 'selected' : ''}>Goods</option>
                        <option value="service" ${item.type === 'service' ? 'selected' : ''}>Service</option>
                    </select>
                </td>
                <td><input type="number" class="item-qty" min="0" step="0.01" value="${item.quantity || 0}" /></td>
                <td><input type="number" class="item-rate" min="0" step="0.01" value="${item.rate || 0}" /></td>
                <td class="item-amount">${(item.amount || 0).toFixed(2)}</td>
                <td><button class="btn-remove" onclick="removeItemRow(this)">×</button></td>
            `;
            
            tbody.appendChild(row);
            
            const qtyInput = row.querySelector('.item-qty');
            const rateInput = row.querySelector('.item-rate');
            
            qtyInput.addEventListener('input', calculateRowTotal);
            rateInput.addEventListener('input', calculateRowTotal);
        });
    } else {
        addItemRow();
    }
    
    updateSerialNumbers();
    calculateTotals();
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function loadFromLocalStorage() {
    const saved = localStorage.getItem('invoiceData');
    if (saved) {
        try {
            const data = JSON.parse(saved);
            populateForm(data);
        } catch (error) {
            console.error('Error loading saved data:', error);
        }
    }
}

// Make removeItemRow available globally for onclick handlers
window.removeItemRow = removeItemRow;

