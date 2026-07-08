<script setup>
import { ref, onMounted } from "vue";
import { useNuiEvent } from "@composables/useNuiEvent";
import registerTheme from "@utils/registerTheme";

const interacts = ref([]);

useNuiEvent("Show", (payload) => {
  const { Id, Expanded, X, Y, Scale, Key, Suptitle, Title, Icon } = payload;

  if (
    typeof Id !== "string" ||
    typeof Expanded !== "boolean" ||
    typeof X !== "number" ||
    typeof Y !== "number" ||
    typeof Scale !== "number" ||
    typeof Key !== "string" ||
    typeof Title !== "string" ||
    (Icon && typeof Icon !== "string") ||
    (Suptitle && typeof Suptitle !== "string")
  ) return;

  const exists = interacts.value.find((p) => p.Id === Id);
  if (exists) {
    Object.assign(exists, payload);
    return;
  }

  interacts.value.push(payload);
});

useNuiEvent("Update", (payload) => {
  const interact = interacts.value.find((p) => p.Id === payload.Id);
  if (!interact) return;

  Object.assign(interact, {
    Expanded: payload.Expanded,
    X: payload.X,
    Y: payload.Y,
    Scale: payload.Scale,
  });
});

useNuiEvent("Remove", (id) => {
  const index = interacts.value.findIndex((p) => p.Id === id);
  if (index !== -1) interacts.value.splice(index, 1);
});

onMounted(() => {
  registerTheme({
    main: {
      rgb: true,
      fromTo: true,
      hover: true,
      grayscaleCheck: true,
      default: "#5865f2"
    },
    mainText: { rgb: true, default: "#ffffff" },
  });
});
</script>

<template>
  <div class="size-full flex items-center justify-center">
    <div
      v-for="interact in interacts"
      :key="interact.Id"
      class="absolute z-0 flex items-center justify-center -translate-x-1/2 -translate-y-1/2"
      :style="{ left: `${interact.X * 100}%`, top: `${interact.Y * 100}%` }"
    >
      <!-- KEY -->
      <div
        class="relative shrink-0 z-10 transition-transform duration-300 ease-[cubic-bezier(.22,1,.36,1)]"
        :style="{
          transform: interact.Expanded
            ? 'translateX(-6px) scale(' + Math.max(0, Math.min(1, interact.Scale)) + ')'
            : 'translateX(0px) scale(' + Math.max(0, Math.min(1, interact.Scale)) + ')'
        }"
      >
        <svg class="overflow-visible size-9" width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="0.5" y="0.5" width="31" height="31" rx="4" class="fill-neutral-900/50" />
          <rect x="0.5" y="0.5" width="31" height="31" rx="4" fill="url(#button)" />
          <rect x="0.5" y="0.5" width="31" height="31" rx="4" class="stroke-main stroke-2" />
          <defs>
            <linearGradient id="button" x1="16" y1="0" x2="16" y2="32" gradientUnits="userSpaceOnUse">
              <stop style="stop-color: rgb(var(--main))" stop-opacity="0" />
              <stop offset="1" style="stop-color: rgb(var(--main))" stop-opacity="0.2" />
            </linearGradient>
          </defs>
        </svg>

        <Transition name="key" mode="out-in">
          <p
            v-if="interact.Expanded"
            key="text"
            class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 font-bold text-md"
          >
            {{ interact.Key }}
          </p>
          <div
            v-else
            key="dot"
            class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
          >
            <div v-if="interact.Icon" class="relative flex items-center justify-center text-white">
              <i :class="['absolute inset-0 text-md text-white/70 animate-ping pointer-events-none', interact.Icon]" />
              <i :class="['relative z-10 text-md', interact.Icon]" />
            </div>

            <div v-else class="relative size-2 bg-main rounded-full">
              <div class="absolute inset-0 scale-150 bg-main/70 rounded-full animate-ping" />
            </div>
          </div>
        </Transition>
      </div>

      <!-- TEXTO -->
      <div
        class="overflow-hidden transition-all duration-300 ease-[cubic-bezier(.22,1,.36,1)]"
        :class="interact.Expanded ? 'max-w-64' : 'max-w-0'"
      >
        <div
          class="whitespace-nowrap transition-all duration-300 ease-[cubic-bezier(.22,1,.36,1)]"
          :class="
            interact.Expanded
              ? 'translate-x-0 opacity-100'
              : '-translate-x-6 opacity-0'
          "
        >
          <div class="text-xs font-medium text-white/50 leading-4">
            {{ interact.Suptitle }}
          </div>

          <p class="font-bold leading-5">
            {{ interact.Title }}
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
