<script setup>
import { ref, watch, onMounted } from "vue";
import InputText from "primevue/inputtext";
import DataTable from "primevue/datatable";
import Column from "primevue/column";
import Tag from "primevue/tag";
import Card from "primevue/card";
import Button from "primevue/button";

const products = ref([
  {
    name: "Laptop Pro",
    category: "Electronics",
    price: 2499,
    status: "In Stock",
    image: "laptoppro.jpg",
  },
  {
    name: "Wireless Mouse",
    category: "Accessories",
    price: 49,
    status: "Low Stock",
    image: "wirelessmouse.jpg",
  },
  {
    name: "Monitor 4K",
    category: "Electronics",
    price: 699,
    status: "Out of Stock",
    image: "monitor4k.jpg",
  },
  {
    name: "Keyboard",
    category: "Accessories",
    price: 149,
    status: "In Stock",
    image: "keyboard.jpg"
  },
]);

const selectedProduct = ref(null);
const searchQuery = ref("");
const loading = ref(false);
const filteredProducts = ref([]);

const searchProducts = () => {
  loading.value = true;
  filteredProducts.value = products.value.filter(
    (product) =>
      product.name.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      product.category.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      product.status.toLowerCase().includes(searchQuery.value.toLowerCase())
  );
  setTimeout(() => {
    loading.value = false;
  }, 300);
};

const getStatusSeverity = (status) => {
  switch (status) {
    case "In Stock":
      return "success";
    case "Low Stock":
      return "warning";
    case "Out of Stock":
      return "danger";
    default:
      return null;
  }
};

watch(searchQuery, () => {
  searchProducts();
});

onMounted(() => {
  filteredProducts.value = [...products.value];
});
</script>

<template>
  <Card>
    <template #title>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xl font-bold">Products Overview</span>
        <Button icon="pi pi-refresh" rounded raised @click="searchProducts" />
      </div>
    </template>
    <template #content>
      <DataTable
        :value="filteredProducts"
        v-model:selection="selectedProduct"
        selectionMode="single"
        :loading="loading"
        :rows="5"
        stripedRows
        paginator
        paginatorTemplate="FirstPageLink PrevPageLink CurrentPageReport NextPageLink LastPageLink"
        currentPageReportTemplate="{first} to {last} of {totalRecords}"
        responsiveLayout="scroll"
        class="p-datatable-sm"
      >
        <Column field="name" header="Name" sortable></Column>
        <Column header="Image">
          <template #body="slotProps">
            <img :src="`https://primefaces.org/cdn/primevue/images/product/${slotProps.data.image}`" :alt="slotProps.data.image" class="w-24 rounded" />
          </template>
        </Column>
        <Column field="price" header="Price" sortable>
          <template #body="{ data }">
            <span class="font-medium">${{ data.price.toLocaleString() }}</span>
          </template>
        </Column>
        <Column field="category" header="Category" sortable></Column>
        <Column header="Status">
          <template #body="slotProps">
            <Tag :severity="getStatusSeverity(slotProps.data.status)" value="{{ slotProps.data.status }}" />
          </template>
        </Column>
        <template #footer>
          In total, there are {{ filteredProducts.length }} products.
        </template>
      </DataTable>
    </template>
  </Card>
</template>
