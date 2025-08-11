document.getElementById('transactionForm').addEventListener('submit', function(event) {
    event.preventDefault(); // Prevent the default form submission

    const formData = new FormData(this);
    const data = {
        date: formData.get('date'),
        customer: formData.get('customer'),
        address: formData.get('address'),
        amount: parseFloat(formData.get('amount')), // Now correctly getting from the form
        online_payment: parseFloat(formData.get('online_payment')) // Now correctly getting from the form
    };

    fetch('/add_transaction', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
    })
    .then(response => response.json())
    .then(transaction => {
        const table = document.getElementById('transactionTable');
        const newRow = document.createElement('tr');
        newRow.id = `transaction-${transaction.id}`;
        newRow.innerHTML = `
            <td>${transaction.id}</td>
            <td>${transaction.date}</td>
            <td>${transaction.customer}</td>
            <td>${transaction.address}</td>
            <td>$${transaction.online_payment}</td>
            <td>$${transaction.profit}</td>
            <td>$${transaction.gCash_balance}</td>
            <td>$${transaction.cash_on_hand}</td>
            <td><button onclick="deleteTransaction(${transaction.id})">Delete</button></td>
        `;
        table.appendChild(newRow);
        this.reset(); // Reset the form fields
        updateTotals(); // Update totals after adding the transaction

        // Update the GCASH balance and cash on hand in the header
        document.querySelector('header span:nth-child(1)').textContent = `GCASH Balance: $${transaction.gCash_balance.toFixed(2)}`;
        document.querySelector('header span:nth-child(2)').textContent = `Cash on Hand: $${transaction.cash_on_hand.toFixed(2)}`;
    })
    .catch(error => {
        console.error('Error adding transaction:', error);
        alert('Failed to add transaction. Please try again.');
    });
});

function deleteTransaction(transactionId) {
    fetch(`/delete_transaction/${transactionId}`, {
        method: 'DELETE'
    })
    .then(response => {
        if (response.ok) {
            // The server now returns the updated balances, so we can use them
            response.json().then(data => {
                document.getElementById(`transaction-${transactionId}`).remove();
                updateTotals(); // Update totals after deleting the transaction
                document.querySelector('header span:nth-child(1)').textContent = `GCASH Balance: $${data.gCashBalance.toFixed(2)}`;
                document.querySelector('header span:nth-child(2)').textContent = `Cash on Hand: $${data.cashOnHand.toFixed(2)}`;
            });
        } else {
            // Handle non-OK responses, e.g., transaction not found
            response.json().then(data => alert(data.message));
        }
    })
    .catch(error => {
        console.error('Error deleting transaction:', error);
        alert('Failed to delete transaction. Please try again.');
    });
}

function updateTotals() {
    let totalProfit = 0;

    // Calculate total profit from the transaction table
    const rows = document.querySelectorAll('#transactionTable tr');
    rows.forEach(row => {
        // Ensure the row has enough children and the profit column exists
        if (row.children.length > 5) {
            const profitText = row.children[5].textContent;
            const profit = parseFloat(profitText.replace('$', '')) || 0;
            totalProfit += profit;
        }
    });

    // Update the total profit in the footer
    document.getElementById('totalProfit').textContent = `$${totalProfit.toFixed(2)}`;
}

// Reset data functionality
document.getElementById('resetButton').addEventListener('click', function() {
    if (confirm('Are you sure you want to reset all data? This action cannot be undone.')) {
        fetch('/reset', {
            method: 'POST'
        })
        .then(response => response.json())
        .then(data => {
            alert(data.message);
            // Clear the transaction table
            document.getElementById('transactionTable').innerHTML = '';
            // Update GCASH balance and cash on hand display
            document.querySelector('header span:nth-child(1)').textContent = `GCASH Balance: $${data.gCashBalance.toFixed(2)}`;
            document.querySelector('header span:nth-child(2)').textContent = `Cash on Hand: $${data.cashOnHand.toFixed(2)}`;
            // Reset totals
            updateTotals();
        })
        .catch(error => {
            console.error('Error resetting data:', error);
            alert('Failed to reset data. Please try again.');
        });
    }
});

// Update GCASH balance functionality
document.getElementById('updateGCashButton').addEventListener('click', function() {
    document.getElementById('updateGCashModal').style.display = 'block';
});

document.getElementById('closeGCashModal').addEventListener('click', function() {
    document.getElementById('updateGCashModal').style.display = 'none';
});

document.getElementById('confirmGCashUpdate').addEventListener('click', function() {
    const newBalanceInput = document.getElementById('newGCashBalance');
    const amount = parseFloat(newBalanceInput.value); // Renamed to 'amount' as it can be positive or negative

    if (isNaN(amount)) { // Allow 0 for no change, but check for NaN
        alert('Please enter a valid number for GCASH balance update.');
        return;
    }

    // Get the current GCASH balance from the header
    const currentGCashBalanceText = document.querySelector('header span:nth-child(1)').textContent;
    const currentGCashBalance = parseFloat(currentGCashBalanceText.replace('GCASH Balance: $', '')) || 0;

    // Calculate the updated GCASH balance
    const updatedGCashBalance = currentGCashBalance + amount; // Add the amount (can be negative for withdrawal)

    if (updatedGCashBalance < 0) {
        alert('GCASH balance cannot go below zero.');
        return;
    }

    fetch('/update_gcash_balance', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ amount: amount }) // Send 'amount' to the server
    })
    .then(response => response.json())
    .then(data => {
        alert(data.message);
        // Update the GCASH balance in the header
        document.querySelector('header span:nth-child(1)').textContent = `GCASH Balance: $${data.gCashBalance.toFixed(2)}`;
        document.getElementById('updateGCashModal').style.display = 'none';
        newBalanceInput.value = ''; // Clear the input field
    })
    .catch(error => {
        console.error('Error updating GCASH balance:', error);
        alert('Failed to update GCASH balance. Please try again.');
    });
});

// Cash Withdrawal functionality
document.getElementById('updateCashButton').addEventListener('click', function() { // Corrected ID to match HTML
    document.getElementById('withdrawCashModal').style.display = 'block';
});

document.getElementById('closeCashModal').addEventListener('click', function() {
    document.getElementById('withdrawCashModal').style.display = 'none';
});

document.getElementById('confirmCashWithdrawal').addEventListener('click', function() {
    const withdrawalAmountInput = document.getElementById('cashWithdrawalAmount');
    const amountToWithdraw = parseFloat(withdrawalAmountInput.value);

    if (isNaN(amountToWithdraw) || amountToWithdraw <= 0) {
        alert('Please enter a valid positive amount to withdraw.');
        return;
    }

    // Get current GCASH balance from header
    const currentGCashBalanceText = document.querySelector('header span:nth-child(1)').textContent;
    const currentGCashBalance = parseFloat(currentGCashBalanceText.replace('GCASH Balance: $', '')) || 0;

    if (amountToWithdraw > currentGCashBalance) {
        alert('Insufficient GCASH balance for withdrawal.');
        return;
    }

    fetch('/withdraw_cash', { // New endpoint for cash withdrawal
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ amount: amountToWithdraw })
    })
    .then(response => response.json())
    .then(data => {
        alert(data.message);
        document.querySelector('header span:nth-child(1)').textContent = `GCASH Balance: $${data.gCashBalance.toFixed(2)}`;
        document.querySelector('header span:nth-child(2)').textContent = `Cash on Hand: $${data.cashOnHand.toFixed(2)}`;
        document.getElementById('withdrawCashModal').style.display = 'none';
        withdrawalAmountInput.value = ''; // Clear the input field
    })
    .catch(error => {
        console.error('Error withdrawing cash:', error);
        alert('Failed to withdraw cash. Please try again.');
    });
});


// Call updateTotals on page load to ensure initial profit is calculated
document.addEventListener('DOMContentLoaded', updateTotals);

