<span class="headline-exclamation">!</span>

<style>
  .headline-exclamation {
    display: inline-block;

    color: var(--amber);
  }

  :global(.headline.animate) .headline-exclamation {
    animation: exclamation-pop var(--duration-slow-1) var(--ease-spring-3)
      var(--duration-gentle-1) both;
  }

  @keyframes exclamation-pop {
    from {
      opacity: 0;

      transform: scale(0.25) rotate(-25deg);
    }
  }
</style>
