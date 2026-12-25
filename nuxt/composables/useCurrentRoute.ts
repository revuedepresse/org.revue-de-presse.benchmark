// The route the browser's address bar has. useRoute() reports the route of
// the component that rendered, and a variant segment's component never mounts
// — no parent renders a <NuxtPage /> — so it goes stale on a client-side move
// between readings. router.currentRoute follows every navigation.
export const useCurrentRoute = () => {
  const router = useRouter();

  return reactive({
    path: computed(() => router.currentRoute.value.path),
    query: computed(() => router.currentRoute.value.query),
    params: computed(() => router.currentRoute.value.params),
    meta: computed(() => router.currentRoute.value.meta),
    fullPath: computed(() => router.currentRoute.value.fullPath),
  });
};
