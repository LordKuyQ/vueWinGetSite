<template>
  <div class="cart">
    <h2>Корзина установки</h2>
    
    <div v-if="cart.length === 0" class="empty-cart">
      Корзина пуста. Добавьте пакеты через поиск.
    </div>
    
    <div v-else class="cart-items">
      <div 
        v-for="pkg in cart" 
        :key="pkg.id"
        class="cart-item"
      >
        <div class="item-info">
          <h3>{{ pkg.name }}</h3>
          <p class="item-id">{{ pkg.id }}</p>
          <p class="item-version">Версия: {{ pkg.version }}</p>
        </div>
        <div class="item-actions">
          <button 
            @click="removeFromCart(pkg.id)"
            class="btn-remove"
          >
            Удалить
          </button>
        </div>
      </div>
      
      <div class="cart-actions">
        <button 
          @click="clearCart"
          class="btn-clear"
        >
          Очистить корзину
        </button>
        <button 
          @click="generateWingetCommand"
          class="btn-generate"
          :disabled="cart.length === 0"
        >
          Сгенерировать команду
        </button>
      </div>
    </div>
    
    <div v-if="showCommandModal" class="modal-overlay" @click="closeModal">
      <div class="modal-content" @click.stop>
        <h3>Сгенерированная команда winget</h3>
        <div class="command-output">
          <pre>{{ wingetCommand }}</pre>
          <button 
            @click="copyToClipboard"
            class="btn-copy"
          >
            {{ copySuccess ? 'Скопировано!' : 'Копировать в буфер' }}
          </button>
        </div>
        <button 
          @click="closeModal"
          class="btn-close"
        >
          Закрыть
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';

interface Package {
  id: string;
  name: string;
  version: string;
  publisher: string;
  description: string;
  tags: string[];
}

const cart = ref<Package[]>([]);
const showCommandModal = ref(false);
const wingetCommand = ref('');
const copySuccess = ref(false);

onMounted(() => {
  loadCart();
});

const loadCart = () => {
  const storedCart = localStorage.getItem('winget-cart');
  if (storedCart) {
    cart.value = JSON.parse(storedCart);
    emit('cart-updated', cart.value);
  }
};

const saveCart = () => {
  localStorage.setItem('winget-cart', JSON.stringify(cart.value));
  emit('cart-updated', cart.value);
};

const addToCart = (pkg: Package) => {
  if (!cart.value.some(item => item.id === pkg.id)) {
    cart.value.push(pkg);
    saveCart();
    emit('package-added', pkg);
  }
};

const removeFromCart = (id: string) => {
  const removedItem = cart.value.find(item => item.id === id);
  cart.value = cart.value.filter(item => item.id !== id);
  saveCart();
  if (removedItem) {
    emit('package-removed', removedItem);
  }
};

const clearCart = () => {
  cart.value = [];
  saveCart();
};

const generateWingetCommand = () => {
  if (cart.value.length === 0) return;
  
  const packageIds = cart.value.map(pkg => `--id ${pkg.id}`).join(' ');
  wingetCommand.value = `winget install ${packageIds} --silent`;
  
  showCommandModal.value = true;
  copySuccess.value = false;
};

const copyToClipboard = () => {
  navigator.clipboard.writeText(wingetCommand.value)
    .then(() => {
      copySuccess.value = true;
      setTimeout(() => {
        copySuccess.value = false;
      }, 2000);
    })
    .catch(err => {
      console.error('Ошибка при копировании в буфер обмена:', err);
    });
};

const closeModal = () => {
  showCommandModal.value = false;
};

const emit = defineEmits<{
  'package-added': [pkg: Package];
  'package-removed': [pkg: Package];
  'cart-updated': [cart: Package[]];
}>();

defineExpose({
  addToCart,
  removeFromCart
});
</script>

<style scoped>
.cart {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
}

.empty-cart {
  text-align: center;
  padding: 40px;
  color: #666;
  font-size: 18px;
}

.cart-items {
  margin-bottom: 20px;
}

.cart-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px;
  border: 1px solid #ddd;
  border-radius: 8px;
  margin-bottom: 10px;
  background-color: #f9f9f9;
}

.item-info h3 {
  margin: 0 0 5px 0;
  color: #333;
}

.item-id {
  font-family: monospace;
  color: #666;
  margin: 0;
}

.item-version {
  color: #777;
  margin: 5px 0 0 0;
}

.item-actions {
  display: flex;
  gap: 10px;
}

.btn-remove {
  padding: 5px 10px;
  background-color: #dc3545;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.btn-remove:hover {
  background-color: #c82333;
}

.cart-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 20px;
}

.btn-clear {
  padding: 8px 16px;
  background-color: #6c757d;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.btn-clear:hover {
  background-color: #5a6268;
}

.btn-generate {
  padding: 8px 16px;
  background-color: #28a745;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.btn-generate:hover:not(:disabled) {
  background-color: #218838;
}

.btn-generate:disabled {
  background-color: #6c757d;
  cursor: not-allowed;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.modal-content {
  background-color: white;
  padding: 20px;
  border-radius: 8px;
  width: 90%;
  max-width: 600px;
  max-height: 80vh;
  overflow-y: auto;
}

.command-output {
  margin: 15px 0;
  padding: 10px;
  background-color: #f4f4f4;
  border-radius: 4px;
  border: 1px solid #ddd;
}

.command-output pre {
  margin: 0;
  white-space: pre-wrap;
  word-break: break-all;
}

.btn-copy {
  margin-top: 10px;
  padding: 8px 16px;
  background-color: #007bff;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.btn-copy:hover {
  background-color: #0056b3;
}

.btn-close {
  margin-top: 10px;
  padding: 8px 16px;
  background-color: #6c757d;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.btn-close:hover {
  background-color: #5a6268;
}

@media (max-width: 768px) {
  .cart-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }
  
  .item-actions {
    align-self: flex-end;
  }
  
  .cart-actions {
    flex-direction: column;
  }
  
  .btn-clear, .btn-generate {
    align-self: flex-end;
  }
}
</style>