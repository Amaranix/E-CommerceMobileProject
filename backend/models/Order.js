const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  orderNumber: {
    type: String,
    required: true,
    unique: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  items: [{
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true
    },
    // Snapshot du produit au moment de la commande (pour le soft delete)
    productSnapshot: {
      name: String,
      price: Number,
      image: String
    },
    quantity: {
      type: Number,
      required: true,
      min: 1
    },
    price: {
      type: Number,
      required: true
    }
  }],
  totalAmount: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['en attente', 'confirmé', 'livré'],
    default: 'en attente'
  }
}, {
  timestamps: true
});

// Méthode pour générer un numéro de commande unique
orderSchema.statics.generateOrderNumber = async function() {
  const count = await this.countDocuments();
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const orderNum = String(count + 1).padStart(5, '0');
  
  return `CMD-${year}${month}${day}-${orderNum}`;
};

module.exports = mongoose.model('Order', orderSchema);