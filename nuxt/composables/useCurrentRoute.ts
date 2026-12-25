// The route the browser's address bar has, which is not always the one
// useRoute() reports.
//
// A day's readings nest: pages/[day].vue is a parent route, the dated page is
// its child and the variant segments are a catch-all child of that, and
// neither parent renders a <NuxtPage />, so the component for the variant
// never mounts. useRoute() then keeps reporting the address of the page that
// did render — the parent — and a client-side move into or between variant
// segments leaves it behind. The URL said /coop-medias while the canonical,
// the title and the list switcher still named the French media's address: the
// reading a reader had just chosen was published under a canonical pointing
// at a different one.
//
// router.currentRoute follows every navigation, nested or not. Exposed as a
// reactive object of the properties the address is read from, so a caller
// reads `route.path` as it always did and cannot accidentally read a stale
// one from somewhere else.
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
