from flask import Flask, render_template, request, jsonify

app = Flask(__name__)

# Sample data
transactions = []
gCashBalance = 0.00
cashOnHand = 0.00

@app.route('/')
def index():
    return render_template('index.html', transactions=transactions, gCashBalance=gCashBalance, cashOnHand=cashOnHand)

@app.route('/add_transaction', methods=['POST'])
def add_transaction():
    global gCashBalance, cashOnHand
    data = request.json
    
    # Basic server-side validation for required fields and types
    try:
        date = data['date']
        customer = data['customer']
        address = data['address']
        amount = float(data['amount'])
        online_payment = float(data['online_payment'])
    except (KeyError, ValueError) as e:
        return jsonify({'message': f'Invalid data provided: {e}'}), 400

    # Ensure amounts are non-negative
    if amount < 0 or online_payment < 0:
        return jsonify({'message': 'Amount and online payment cannot be negative.'}), 400
    
    # Ensure online_payment does not exceed total amount
    if online_payment > amount:
        return jsonify({'message': 'Online payment cannot exceed total amount.'}), 400

    # Calculate profit before updating balances
    profit = amount - online_payment

    # Update global balances
    gCashBalance -= online_payment
    cashOnHand += amount

    transaction = {
        'id': len(transactions) + 1,
        'date': date,
        'customer': customer,
        'address': address,
        'amount': amount,
        'online_payment': online_payment,
        'profit': profit,
        'gCash_balance': gCashBalance, # Use the updated global balance
        'cash_on_hand': cashOnHand # Use the updated global balance
    }
    
    transactions.append(transaction)
    return jsonify(transaction)

@app.route('/delete_transaction/<int:transaction_id>', methods=['DELETE'])
def delete_transaction(transaction_id):
    global gCashBalance, cashOnHand
    transaction_to_delete = None
    for i, t in enumerate(transactions):
        if t['id'] == transaction_id:
            transaction_to_delete = t
            transactions.pop(i) # Remove the transaction from the list
            break

    if transaction_to_delete:
        # Revert the balance changes
        gCashBalance += transaction_to_delete['online_payment']
        cashOnHand -= transaction_to_delete['amount']
        return jsonify({'message': 'Transaction deleted successfully', 'gCashBalance': gCashBalance, 'cashOnHand': cashOnHand}), 200
    return jsonify({'message': 'Transaction not found'}), 404

@app.route('/reset', methods=['POST'])
def reset_data():
    global transactions, gCashBalance, cashOnHand
    transactions = []  # Clear the transactions list
    gCashBalance = 0.00  # Reset GCASH balance to initial value
    cashOnHand = 0.00  # Reset cash on hand to initial value
    return jsonify({'message': 'Data reset successfully', 'gCashBalance': gCashBalance, 'cashOnHand': cashOnHand})

@app.route('/update_gcash_balance', methods=['POST'])
def update_gcash_balance():
    global gCashBalance
    data = request.json
    
    try:
        amount = float(data['amount']) # Now expecting an 'amount' to add/subtract
    except (KeyError, ValueError):
        return jsonify({'message': 'Invalid amount value provided.'}), 400

    # Update GCASH balance by adding the amount (can be negative for withdrawal)
    new_gCashBalance = gCashBalance + amount

    if new_gCashBalance < 0:
        return jsonify({'message': 'GCASH balance cannot go below zero.'}), 400

    gCashBalance = new_gCashBalance
    return jsonify({'message': 'GCASH balance updated successfully', 'gCashBalance': gCashBalance})

@app.route('/withdraw_cash', methods=['POST'])
def withdraw_cash():
    global gCashBalance, cashOnHand
    data = request.json

    try:
        amount_to_withdraw = float(data['amount'])
    except (KeyError, ValueError):
        return jsonify({'message': 'Invalid withdrawal amount provided.'}), 400

    if amount_to_withdraw <= 0:
        return jsonify({'message': 'Withdrawal amount must be positive.'}), 400

    if amount_to_withdraw > gCashBalance:
        return jsonify({'message': 'Insufficient GCASH balance for withdrawal.'}), 400

    gCashBalance -= amount_to_withdraw
    cashOnHand += amount_to_withdraw

    return jsonify({'message': 'Cash withdrawn successfully', 'gCashBalance': gCashBalance, 'cashOnHand': cashOnHand})


if __name__ == '__main__':
    app.run(debug=True)

