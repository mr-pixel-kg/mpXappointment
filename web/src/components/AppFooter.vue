<script setup>
import Card from 'primevue/card';
</script>
<template>

  <Card class="max-w-7xl mx-auto w-full">
  <template #content>
      <div class="flex justify-between items-center sm:flex-row flex-col gap-2">
        <div class="text-sm text-surface-600">2025 mr. pixel KG</div>
        <div class="flex gap-4">
          <a
              href="https://www.facebook.com/mrpixel.de/"
              target="_blank"
              rel="noopener noreferrer"
              class="text-surface-600 hover:text-primary transition-colors text-sm"
          >
            <i class="pi pi-facebook text-xl"></i>
          </a>
          <a
              href="https://mr-pixel.de/"
              target="_blank"
              rel="noopener noreferrer"
              class="text-surface-600 hover:text-primary transition-colors text-sm"
          >
            <i class="pi pi-globe text-xl"></i>
          </a>
          <a
              href="https://www.linkedin.com/company/mr-pixel-kg"
              target="_blank"
              rel="noopener noreferrer"
              class="text-surface-600 hover:text-primary transition-colors text-sm"
          >
            <i class="pi pi-linkedin text-xl"></i>
          </a>
        </div>
      </div>
    </template>
</Card>

</template>
