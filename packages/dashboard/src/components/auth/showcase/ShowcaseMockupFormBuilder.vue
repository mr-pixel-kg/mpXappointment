<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import {
  GripVertical,
  Type,
  Mail,
  Phone,
  ChevronDown,
  Circle,
  CalendarDays,
} from 'lucide-vue-next';

const { t } = useI18n();
</script>

<template>
  <div class="bg-background pointer-events-none flex h-full flex-col rounded-lg border shadow-sm">
    <div class="flex items-center gap-2 border-b px-3 py-2">
      <div class="flex gap-1.5">
        <div class="bg-destructive/60 size-2.5 rounded-full" />
        <div class="size-2.5 rounded-full bg-yellow-500/60" />
        <div class="size-2.5 rounded-full bg-green-500/60" />
      </div>
      <div class="flex gap-1 text-[10px]">
        <div class="bg-muted text-foreground rounded px-2 py-0.5 font-medium">
          {{ t('auth.showcase.mockup.formBuilder.editor') }}
        </div>
        <div class="text-muted-foreground px-2 py-0.5">
          {{ t('auth.showcase.mockup.formBuilder.preview') }}
        </div>
      </div>
    </div>

    <div class="flex flex-1 overflow-hidden">
      <div class="flex w-1/3 flex-col border-r">
        <div
          class="text-muted-foreground px-3 py-1.5 text-[9px] font-medium tracking-wider uppercase"
        >
          {{ t('auth.showcase.mockup.formBuilder.steps') }}
        </div>
        <div class="flex flex-col gap-0.5 px-2">
          <div
            class="border-primary bg-primary/5 flex items-center gap-1.5 rounded border px-2 py-1.5"
          >
            <GripVertical class="text-muted-foreground size-2.5 shrink-0" />
            <div class="text-foreground truncate text-[9px] font-medium">
              {{ t('auth.showcase.mockup.formBuilder.contactInfo') }}
            </div>
            <div class="bg-muted text-muted-foreground ml-auto rounded px-1 text-[8px]">
              3
            </div>
          </div>
          <div class="flex items-center gap-1.5 rounded border border-transparent px-2 py-1.5">
            <GripVertical class="text-muted-foreground size-2.5 shrink-0" />
            <div class="text-foreground truncate text-[9px]">
              {{ t('auth.showcase.mockup.formBuilder.service') }}
            </div>
            <div class="bg-muted text-muted-foreground ml-auto rounded px-1 text-[8px]">
              2
            </div>
          </div>
          <div class="flex items-center gap-1.5 rounded border border-transparent px-2 py-1.5">
            <GripVertical class="text-muted-foreground size-2.5 shrink-0" />
            <div class="text-foreground truncate text-[9px]">
              {{ t('auth.showcase.mockup.formBuilder.confirmation') }}
            </div>
            <div class="bg-muted text-muted-foreground ml-auto rounded px-1 text-[8px]">
              1
            </div>
          </div>
        </div>
        <div class="mt-auto border-t px-2 py-2">
          <div class="bg-muted text-muted-foreground rounded py-1 text-center text-[9px]">
            {{ t('auth.showcase.mockup.formBuilder.addStep') }}
          </div>
        </div>
      </div>

      <div class="flex flex-1 flex-col">
        <div class="border-b px-3 py-2">
          <div class="text-foreground text-[10px] font-medium">
            {{ t('auth.showcase.mockup.formBuilder.contactInformation') }}
          </div>
        </div>

        <div class="flex items-center gap-1 border-b px-3 py-1.5">
          <div class="bg-muted text-muted-foreground flex items-center justify-center rounded p-1">
            <Type class="size-2.5" />
          </div>
          <div class="bg-muted text-muted-foreground flex items-center justify-center rounded p-1">
            <Mail class="size-2.5" />
          </div>
          <div class="bg-muted text-muted-foreground flex items-center justify-center rounded p-1">
            <Phone class="size-2.5" />
          </div>
          <div class="bg-muted text-muted-foreground flex items-center justify-center rounded p-1">
            <ChevronDown class="size-2.5" />
          </div>
          <div class="bg-muted text-muted-foreground flex items-center justify-center rounded p-1">
            <Circle class="size-2.5" />
          </div>
          <div class="bg-muted text-muted-foreground flex items-center justify-center rounded p-1">
            <CalendarDays class="size-2.5" />
          </div>
        </div>

        <div class="flex flex-col">
          <div class="border-primary/20 bg-primary/5 flex items-center gap-1.5 border-b px-3 py-2">
            <GripVertical class="text-muted-foreground size-2.5 shrink-0" />
            <Type class="text-muted-foreground size-2.5 shrink-0" />
            <div class="text-foreground text-[9px] font-medium">
              {{ t('auth.showcase.mockup.formBuilder.fullName') }}
            </div>
            <div class="bg-primary/10 text-primary ml-auto rounded px-1 text-[8px]">
              {{ t('auth.showcase.mockup.formBuilder.required') }}
            </div>
          </div>
          <div class="flex items-center gap-1.5 border-b px-3 py-2">
            <GripVertical class="text-muted-foreground size-2.5 shrink-0" />
            <Mail class="text-muted-foreground size-2.5 shrink-0" />
            <div class="text-foreground text-[9px]">
              {{ t('auth.showcase.mockup.formBuilder.emailAddress') }}
            </div>
            <div class="bg-primary/10 text-primary ml-auto rounded px-1 text-[8px]">
              {{ t('auth.showcase.mockup.formBuilder.required') }}
            </div>
          </div>
          <div class="flex items-center gap-1.5 px-3 py-2">
            <GripVertical class="text-muted-foreground size-2.5 shrink-0" />
            <Phone class="text-muted-foreground size-2.5 shrink-0" />
            <div class="text-foreground text-[9px]">
              {{ t('auth.showcase.mockup.formBuilder.phoneNumber') }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
