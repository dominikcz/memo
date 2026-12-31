<script>
    import MarkdownDocs from "@dominikcz/greg";

    /** On a narrow screen the sidebar is a drawer, which Greg does not have by itself. */
    let open = $state(false);

    function onclick(event) {
        if (!event.target.closest(".menu-button, .greg-body > aside") || event.target.closest("aside a")) {
            open = false;
        }
    }
</script>

<svelte:window {onclick} onkeydown={(event) => event.key === "Escape" && (open = false)} />

<div class={["shell", { "menu-open": open }]}>
    <MarkdownDocs />
    <button type="button" class="menu-button" aria-expanded={open} onclick={() => (open = !open)}>
        <span class={["icon", open ? "i-x" : "i-menu"]}></span>
        {open ? "Close" : "Menu"}
    </button>
</div>
