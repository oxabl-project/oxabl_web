export async function mountPlayground(host: HTMLElement): Promise<void> {
  const [React, { createRoot }, { Playground }] = await Promise.all([
    import("react"),
    import("react-dom/client"),
    import("@/components/Playground"),
  ])
  createRoot(host).render(React.createElement(Playground))
}
