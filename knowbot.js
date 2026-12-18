/*!
 * Knowbot JavaScript Library
 * Version: 1.5.1
 * https://www.knowbot.uk
 * Copyright Mike Hudson Foundation
 *
 * Integrate Knowbot with your website.
 * Works as both global script and ES6 module.
 *
 * Author: Ben Knowles, digitalgarden.co
 * Released under the GPLv3 license
 */

class Knowbot {
  constructor(options = {}) {
    // Merge user-provided options over the default options.
    this.options = { ...Knowbot.defaults, ...options };

    // Validate options.
    this._validateOptions();

    // DOM element IDs and selectors.
    this.id = {
      button: "knowbot-button",
      closeButton: "knowbot-close",
      focusGuard: "knowbot-focus-guard",
      timeoutWarning: "knowbot-timeout",
      timeoutText: "knowbot-timeout-text",
      timeoutButton: "knowbot-timeout-button",
      timeoutClose: "knowbot-timeout-close",
      iframeWrapper: "knowbot-iframe-wrapper",
      iframe: "knowbot-iframe",
      container: "knowbot-container",
    };

    // Cache DOM element references.
    this.el = {};

    // Mobile breakpoint.
    this._mobileBreakpoint = 600; // Device pixel width. Needs to match CSS media query.

    // Scrolling enabled.
    this._scrollingEnabled = true; // Store the scrolling status.

    // Timeout duration.
    this.timeoutDuration = 3600000; // 60 minutes.

    // How long before the timeout to warn, giving time to keep the chat open
    // (WCAG 2.2 Success Criterion 2.2.1, Timing Adjustable).
    this.timeoutWarningDuration = 120000; // 2 minutes.

    // Timer references: the warning, then the final timeout.
    this.timer = undefined;
    this._expiryTimer = undefined;

    // Whether the timeout warning is showing, and where focus was before it.
    this._warningShown = false;
    this._focusBeforeWarning = null;

    // Track open state.
    this.isOpen = false;

    // Whether the open chat is currently modal. On wider screens the chat is
    // a non-modal dialog beside the page, which stays usable. When it fills
    // the screen (small screens, or high zoom), it's modal: the page behind
    // it is hidden from screen readers, made inert, and focus is kept inside.
    this._modal = false;

    // The element that opened Knowbot, to return focus to on close.
    this._opener = null;

    // Set while Shift+Tab is wrapping focus from Close to the end of the chat.
    this._wrappingBackwards = false;

    // Track whether we've already preconnected to the iframe origin.
    this._preconnected = false;

    // Throttle/debounce timers.
    this._scrollThrottleTimer = null;
    this._interactionDebounceTimer = null;

    // Scroll prevention storage.
    this._originalScrollY = 0;
    this._originalBodyStyle = {};
    this._hiddenElements = [];

    // Defer DOM-dependent setup until the document is ready. Supports
    // consent management autoblocking, which can delay this script
    // until after DOMContentLoaded has already fired.
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => this._setup());
    } else {
      this._setup();
    }
  }

  _setup() {
    // Guard against duplicate instances (e.g. the loader script included
    // more than once) reusing the same fixed element IDs.
    if (document.getElementById(this.id.container)) {
      console.warn(
        "Knowbot: An instance is already running on this page. Skipping duplicate initialization.",
      );
      return;
    }

    // Cache body classList.
    this._bodyClassList = document.body.classList;

    // Initialize the Knowbot instance.
    this._init();
  }

  _validateOptions() {
    // Validate options object.
    if (typeof this.options !== "object" || this.options === null) {
      throw new Error("Knowbot: Options must be an object.");
    }

    // Validate required URL.
    this._validateUrl();

    // Validate string options.
    this._validateStringOptions();

    // Validate boolean options.
    this._validateBooleanOptions();

    // Validate numeric options.
    this._validateNumericOptions();

    // Validate excludePaths array.
    this._validateExcludePaths();

    // Validate boolean/mixed options.
    this._validateMixedOptions();
  }

  _validateUrl() {
    // Check if URL is provided.
    if (
      !this.options.url ||
      typeof this.options.url !== "string" ||
      this.options.url.trim() === ""
    ) {
      throw new Error(
        "Knowbot: URL option is required and must be a non-empty string.",
      );
    }

    // Validate URL format.
    try {
      new URL(this.options.url);
    } catch (error) {
      throw new Error(
        `Knowbot: Invalid URL format provided: "${this.options.url}". Please provide a valid URL.`,
      );
    }
  }

  _validateStringOptions() {
    const stringOptions = [
      "buttonAriaLabel",
      "buttonTextColor",
      "buttonTextColorHover",
      "buttonBgColor",
      "buttonBgColorHover",
      "buttonFontFamily",
      "buttonFontWeight",
      "buttonFontSize",
      "buttonFontSizeLarge",
      "buttonLineHeight",
      "buttonBorderWidth",
      "buttonBorderColor",
      "buttonBorderColorHover",
      "buttonBorderRadius",
      "buttonBoxShadow",
      "buttonPadding",
      "buttonDistanceBottom",
      "buttonDistanceRight",
      "iframeBorderColor",
      "iframeBorderRadius",
      "iframeBoxShadow",
      "iframeCloseAriaLabel",
      "iframeWidth",
      "iframeTitle",
      "iframeAriaLabel",
      "timeoutWarningText",
      "timeoutButtonText",
      "timeoutCloseText",
    ];

    stringOptions.forEach((option) => {
      if (
        this.options[option] !== undefined &&
        typeof this.options[option] !== "string"
      ) {
        throw new Error(
          `Knowbot: Option "${option}" must be a string, received ${typeof this.options[option]}.`,
        );
      }
    });
  }

  _validateBooleanOptions() {
    const booleanOptions = [
      "iframeResetOnClose",
      "iframePreconnect",
      "disableBackgroundScrollOnMobile",
    ];

    booleanOptions.forEach((option) => {
      if (
        this.options[option] !== undefined &&
        typeof this.options[option] !== "boolean"
      ) {
        throw new Error(
          `Knowbot: Option "${option}" must be a boolean, received ${typeof this.options[option]}.`,
        );
      }
    });
  }

  _validateNumericOptions() {
    const numericOptions = [
      "buttonConditionWindowMinHeight",
      "buttonConditionScrollDistance",
      "buttonOpacity",
      "buttonOpacityHover",
      "iframeOpacity",
    ];

    numericOptions.forEach((option) => {
      if (this.options[option] !== undefined) {
        // Check type first
        if (
          typeof this.options[option] !== "number" ||
          isNaN(this.options[option])
        ) {
          throw new Error(
            `Knowbot: Option "${option}" must be a number, received ${typeof this.options[option]} "${this.options[option]}".`,
          );
        }

        // Check general range (non-negative)
        if (this.options[option] < 0) {
          throw new Error(
            `Knowbot: Option "${option}" must be non-negative, received ${this.options[option]}.`,
          );
        }

        // Check specific range constraints
        if (
          option === "buttonOpacity" &&
          (this.options[option] < 0.8 || this.options[option] > 1)
        ) {
          throw new Error(
            `Knowbot: Option "${option}" must be between 0.8 and 1, received ${this.options[option]}.`,
          );
        } else if (
          option === "buttonOpacityHover" &&
          (this.options[option] < 0.8 || this.options[option] > 1)
        ) {
          throw new Error(
            `Knowbot: Option "${option}" must be between 0.8 and 1, received ${this.options[option]}.`,
          );
        } else if (
          option === "iframeOpacity" &&
          (this.options[option] < 0.95 || this.options[option] > 1)
        ) {
          throw new Error(
            `Knowbot: Option "${option}" must be between 0.95 and 1, received ${this.options[option]}.`,
          );
        }
      }
    });
  }

  _validateExcludePaths() {
    // Validate excludePaths array.
    if (this.options.excludePaths !== undefined) {
      if (!Array.isArray(this.options.excludePaths)) {
        throw new Error(
          `Knowbot: Option "excludePaths" must be an array, received ${typeof this.options.excludePaths}.`,
        );
      }
      this.options.excludePaths.forEach((path, index) => {
        if (typeof path !== "string") {
          throw new Error(
            `Knowbot: All items in "excludePaths" must be strings, item at index ${index} is ${typeof path}.`,
          );
        }
      });
    }
  }

  _validateMixedOptions() {
    // Validate button option (string or false).
    if (
      this.options.button !== undefined &&
      this.options.button !== false &&
      typeof this.options.button !== "string"
    ) {
      throw new Error(
        `Knowbot: Option "button" must be a string or false, received ${typeof this.options.button}.`,
      );
    }

    // Warn that buttonBoxShadow is ignored.
    if (this.options.buttonBoxShadow !== "none") {
      console.warn(
        'Knowbot: Option "buttonBoxShadow" is no longer supported and will be ignored. Floating button shadows cause a display issue in iOS Safari.',
      );
    }

    // Check for unknown options.
    const validOptions = Object.keys(Knowbot.defaults);
    Object.keys(this.options).forEach((option) => {
      if (!validOptions.includes(option)) {
        console.warn(`Knowbot: Unknown option "${option}" will be ignored.`);
      }
    });
  }

  _init() {
    // Render UI elements.
    this._render();

    // Cache element references after rendering.
    this.el.button = document.getElementById(this.id.button);
    this.el.closeButton = document.getElementById(this.id.closeButton);
    this.el.focusGuard = document.getElementById(this.id.focusGuard);
    this.el.timeoutWarning = document.getElementById(this.id.timeoutWarning);
    this.el.timeoutText = document.getElementById(this.id.timeoutText);
    this.el.timeoutButton = document.getElementById(this.id.timeoutButton);
    this.el.timeoutClose = document.getElementById(this.id.timeoutClose);
    this.el.iframe = undefined; // Dynamically set later.
    this.el.iframeWrapper = document.getElementById(this.id.iframeWrapper);
    this.el.container = document.getElementById(this.id.container);
    this.el.launchers = document.querySelectorAll(
      '[href="#knowbot"], .knowbot',
    );

    // Tell screen readers that custom launchers open the chat dialog, and
    // whether it's open, as the floating button does.
    this.el.launchers.forEach((launcher) => {
      launcher.setAttribute("aria-haspopup", "dialog");
      launcher.setAttribute("aria-controls", this.id.iframeWrapper);
    });
    this._setExpanded(false);

    // Matches when the chat fills the screen, and so is modal.
    this._fullScreenQuery = window.matchMedia(
      `(max-width: ${this._mobileBreakpoint}px)`,
    );

    // Initial scroll check. Deferred to avoid forced reflow.
    requestAnimationFrame(() => this._updateActiveClass());

    // Set up event listeners.
    this._eventListeners();
  }

  _eventListeners() {
    // Keyboard activation helper for custom button elements (Enter and Space).
    const activateOnKey = (el, handler) => {
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handler();
        }
      });
    };

    // Open Knowbot when the floating button is clicked or activated by keyboard.
    if (this.options.button) {
      this.el.button.addEventListener("click", () => {
        this._openKnowbot(this.el.button);
      });
      activateOnKey(this.el.button, () => this._openKnowbot(this.el.button));
    }

    // Open Knowbot when a launcher button or link is clicked.
    if (this.el.launchers) {
      this.el.launchers.forEach((launcher) => {
        launcher.addEventListener("click", (e) => {
          this._openKnowbot(launcher);
          e.preventDefault();
        });
      });
    }

    // Preconnect to the iframe origin on early signals of intent, so the
    // connection is warm by the time the user actually clicks, without
    // opening it for visitors who never interact with the page at all.
    if (this.options.iframePreconnect) {
      const warmUp = () => this._preconnect();

      // Hover/focus of the launch button or a custom launcher. Touch
      // isn't bound here: it bubbles to window, so the page-wide
      // touchstart listener below already covers a touch on the button.
      const triggers = this.options.button
        ? [this.el.button, ...this.el.launchers]
        : this.el.launchers;
      triggers.forEach((trigger) => {
        trigger.addEventListener("mouseenter", warmUp);
        trigger.addEventListener("focus", warmUp);
      });

      // The page's first scroll or touch. On mobile in particular, a
      // visitor usually interacts with the page before they reach the
      // launch button, giving more lead time than waiting for a touch
      // on the button itself. mousemove is deliberately excluded here:
      // on desktop it fires on the slightest cursor twitch, so it
      // triggers for almost every visitor almost immediately - in
      // effect the same as firing on load, for everyone, which is what
      // this is meant to avoid.
      ["scroll", "touchstart"].forEach((eventName) => {
        window.addEventListener(eventName, warmUp, {
          once: true,
          passive: true,
        });
      });
    }

    // Close the iframe and restore floating button.
    if (this.el.closeButton) {
      this.el.closeButton.addEventListener("click", () => {
        this._closeKnowbot();
      });
      activateOnKey(this.el.closeButton, () => this._closeKnowbot());

      // When the chat is modal, Shift+Tab from Close wraps round to the end
      // of the chat, rather than leaving it for the page behind. The chat is
      // a cross-origin iframe, so its last control can't be focused directly.
      // Instead focus moves to the guard after the iframe and the browser's
      // own Shift+Tab then continues backwards from there, into the chat.
      this.el.closeButton.addEventListener("keydown", (e) => {
        if (e.key === "Tab" && e.shiftKey && this._modal) {
          this._wrappingBackwards = true;
          this.el.focusGuard.focus();
          this._wrappingBackwards = false;
        }
      });
    }

    // When the chat is modal, tabbing forwards out of it lands on the focus
    // guard after the iframe, which wraps round to Close. Otherwise the guard
    // isn't in the tab order and Tab carries on out of the chat.
    this.el.focusGuard.addEventListener("focus", () => {
      if (this._modal && !this._wrappingBackwards) {
        this.el.closeButton.focus();
      }
    });

    // If focus is somewhere outside the modal chat, Tab and Shift+Tab bring
    // it back to Close rather than moving through the page behind it.
    document.addEventListener("keydown", (e) => {
      if (
        e.key === "Tab" &&
        this._modal &&
        !this.el.container.contains(document.activeElement)
      ) {
        e.preventDefault();
        this.el.closeButton.focus();
      }
    });

    // Close on Escape, wherever focus is. On wider screens the chat can
    // cover part of the page, so Escape lets keyboard users uncover an
    // element they've tabbed to on the page without moving focus (WCAG 2.2
    // Success Criterion 2.4.11, Focus Not Obscured). Focus stays where it is,
    // and the conversation is kept. When the chat is closed, Escape hides the
    // timeout warning instead, which can also cover part of the page. Escape
    // already handled by the page, e.g. to close one of its own menus, is
    // left alone.
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (this.isOpen) {
        this._closeKnowbot();
      } else {
        this._hideTimeoutWarning();
      }
    });

    // On wider screens, if keyboard focus moves to an element on the page that
    // the open chat covers, even partly, close the chat so the element can be
    // seen (WCAG 2.2 Success Criteria 2.4.11 and 2.4.12, Focus Not Obscured).
    // Focus stays on the element, and the conversation is kept, as with
    // Escape. Mouse clicks are left alone, as what's clicked is already seen.
    document.addEventListener("focusin", (e) => {
      if (
        this.isOpen &&
        !this._modal &&
        this._isCoveredBy(e.target, this.el.iframeWrapper)
      ) {
        this._closeKnowbot();
      }

      // Likewise, hide the floating button while keyboard focus is on an
      // element it covers, even partly, and show it again once focus moves
      // on.
      this._updateButtonCovering(e.target);
    });

    // Show the floating button again when focus leaves the page, e.g. to the
    // browser's address bar.
    document.addEventListener("focusout", (e) => {
      if (!e.relatedTarget) this._updateButtonCovering(null);
    });

    // Switch between modal and non-modal if the chat starts or stops filling
    // the screen while open, e.g. when a phone is rotated or the page zoomed.
    this._fullScreenQuery.addEventListener("change", () => this._updateModal());

    // Keep the chat from the timeout warning.
    this.el.timeoutButton.addEventListener("click", () => {
      this._startOrResetTimer();
    });
    activateOnKey(this.el.timeoutButton, () => this._startOrResetTimer());

    // Close the timeout warning without keeping the chat. The timeout carries
    // on, so the chat is still cleared.
    this.el.timeoutClose.addEventListener("click", () => {
      this._hideTimeoutWarning();
    });
    activateOnKey(this.el.timeoutClose, () => this._hideTimeoutWarning());

    // Messages from the chat. Key presses and other activity inside the
    // iframe don't reach this page, so the chat sends messages instead:
    // - knowbot:close, e.g. when Escape is pressed inside the chat.
    // - knowbot:activity, while someone is using the chat, to restart the
    //   timeout. This also dismisses the timeout warning.
    // Only messages from our own iframe, or a frame nested inside it, are
    // accepted. The iframe's origin isn't checked, because the chat URL
    // redirects to a different host.
    window.addEventListener("message", (e) => {
      if (!this.isOpen || !e.data || !this._isFromChat(e.source)) {
        return;
      }
      if (e.data.type === "knowbot:close") {
        this._closeKnowbot();
      } else if (e.data.type === "knowbot:activity") {
        this._startOrResetTimer();
      }
    });

    // Set up scroll position based display with throttling.
    window.addEventListener("scroll", () => {
      this._throttledScrollHandler();
    });

    // Add user interaction listeners to reset timer when Knowbot is open with debouncing.
    window.addEventListener("mousemove", () => {
      this._debouncedInteractionEvent();
    });
    window.addEventListener("touchstart", () => {
      this._debouncedInteractionEvent();
    });
    window.addEventListener("keydown", () => {
      this._debouncedInteractionEvent();
    });
  }

  _isFromChat(source) {
    // True if the message came from the chat iframe or a frame nested inside
    // it, e.g. a component or widget the chat runs in its own iframe. Walks up
    // the sender's parents, which is allowed across origins.
    const chat = this.el.iframe && this.el.iframe.contentWindow;
    if (!chat) return false;
    let win = source;
    try {
      while (win) {
        if (win === chat) return true;
        if (win === win.parent) return false; // Reached the top window.
        win = win.parent;
      }
    } catch (error) {
      // Not a window, e.g. a MessagePort.
    }
    return false;
  }

  _throttledScrollHandler() {
    // Throttle scroll events to improve performance.
    if (this._scrollThrottleTimer) return;

    this._scrollThrottleTimer = setTimeout(() => {
      this._updateActiveClass();
      // Scrolling can move the focused element out from under the floating
      // button, or under it.
      this._updateButtonCovering(document.activeElement);
      this._scrollThrottleTimer = null;
    }, 16); // ~60fps
  }

  _debouncedInteractionEvent() {
    // Debounce user interactions to prevent excessive timer resets.
    clearTimeout(this._interactionDebounceTimer);
    this._interactionDebounceTimer = setTimeout(() => {
      this._interactionEvent();
    }, 100); // 100ms debounce
  }

  _interactionEvent() {
    // Reset timer if Knowbot is open. Once the timeout warning has appeared,
    // passive activity on the page, such as moving the mouse, no longer does
    // this. So the warning can't disappear before it has been read, and
    // closing it doesn't keep the chat. Only Keep chat, activity in the chat
    // or opening it again does.
    if (this.isOpen && !this._expiryTimer) {
      this._startOrResetTimer();
    }
  }

  _preconnect() {
    // Only need to do this once per page load.
    if (this._preconnected) return;
    this._preconnected = true;

    // knowbot.uk redirects to the Render host that actually serves the
    // iframe, so both need preconnecting.
    const hosts = ["knowbot.uk", "mhfprod.onrender.com"];

    hosts.forEach((host) => {
      const link = document.createElement("link");
      link.rel = "preconnect";
      link.href = `https://${host}`;
      link.crossOrigin = "anonymous";
      document.head.appendChild(link);
    });
  }

  _openKnowbot(opener) {
    // Already open: move focus into the chat. On wider screens the page stays
    // usable while the chat is open, so a launcher on the page is a quick way
    // back to the chat.
    if (this.isOpen) {
      if (opener) this._opener = opener;
      this.el.closeButton.focus();
      return;
    }

    // Remember what opened Knowbot, so focus can return to it on close.
    // Prefer the element that was clicked or activated, then whatever had
    // focus, e.g. when opened from the API.
    this._opener =
      opener ||
      (document.activeElement !== document.body ? document.activeElement : null);

    // Set open state.
    this.isOpen = true;

    // Add knowbot-open class to body.
    this._bodyClassList.add("knowbot-open");

    // Create iframe if it doesn't already exist.
    if (!this.el.iframe) {
      const iframe = document.createElement("iframe");
      iframe.id = this.id.iframe;
      iframe.src = this.options.url;
      iframe.title = this.options.iframeTitle;
      iframe.setAttribute("aria-hidden", "true");
      // Insert before the focus guard, which must stay last in the dialog.
      this.el.iframeWrapper.insertBefore(iframe, this.el.focusGuard);
      this.el.iframe = iframe;
    } else if (this.el.iframe.src !== this.options.url) {
      // Restore iframe src if it was reset by timer.
      this.el.iframe.src = this.options.url;
    }

    // Reveal the container.
    this.el.container.style.display = "block";

    // Force a reflow so the open transition runs from the closed state.
    void this.el.iframeWrapper.offsetWidth;

    // Start the open animation.
    this.el.iframeWrapper.classList.add("knowbot-panel-open");

    // Accessibility: expose iframe and mark wrapper as a dialog. Whether
    // it's modal is set below, by _updateModal.
    this.el.iframe.setAttribute("aria-hidden", "false");
    this.el.iframeWrapper.setAttribute("role", "dialog");
    this.el.iframeWrapper.setAttribute("aria-label", this.options.iframeAriaLabel);

    // Show close button.
    this.el.closeButton.style.display = "block";

    // Hide floating button, and update its and the launchers' expanded state.
    if (this.options.button) {
      this.el.button.style.display = "none";
    }
    this._setExpanded(true);

    // Make the chat modal if it fills the screen.
    this._updateModal();

    // Move focus to the close button.
    this.el.closeButton.focus();

    // Start timer.
    this._startOrResetTimer();

    // Update active class.
    this._updateActiveClass();
  }

  _closeKnowbot() {
    // Guard.
    if (!this.isOpen) return;

    // Set closed state.
    this.isOpen = false;

    // Hide the timeout warning without keeping the chat. The timeout carries
    // on, so a closed conversation is still cleared.
    this._hideTimeoutWarning(false);

    // Remove knowbot-open class from body.
    this._bodyClassList.remove("knowbot-open");

    // Return the panel to its closed state.
    this.el.iframeWrapper.classList.remove("knowbot-panel-open");

    // Fully hide the container. The iframe stays mounted to preserve the
    // conversation.
    this.el.container.style.display = "none";

    // Accessibility: hide iframe and remove dialog role from wrapper.
    this.el.iframe.setAttribute("aria-hidden", "true");
    this.el.iframeWrapper.removeAttribute("role");
    this.el.iframeWrapper.removeAttribute("aria-label");

    // Hide close button.
    this.el.closeButton.style.display = "none";

    // Show floating button, and update its and the launchers' expanded state.
    if (this.options.button) {
      this.el.button.style.display = "block";
    }
    this._setExpanded(false);

    // If the chat was modal, restore the page behind it and its scrolling.
    this._updateModal();

    // Update active class.
    this._updateActiveClass();

    // Return focus to the exact button or link that opened Knowbot. Done
    // after the scroll position and floating button are restored, so the
    // opener is focusable and focusing it doesn't jump the page.
    this._restoreFocus();

    // Reset iframe.
    if (this.options.iframeResetOnClose) {
      this._resetIframe();
    }
  }

  _setExpanded(expanded) {
    // Mark the floating button and custom launchers as open or closed.
    const value = expanded ? "true" : "false";
    if (this.options.button && this.el.button) {
      this.el.button.setAttribute("aria-expanded", value);
    }
    this.el.launchers.forEach((launcher) => {
      launcher.setAttribute("aria-expanded", value);
    });
  }

  _restoreFocus() {
    const opener = this._opener;
    this._opener = null;

    // Only move focus if it was in the chat (or has been lost to the page
    // body), so a timeout close doesn't pull focus from elsewhere.
    const active = document.activeElement;
    if (
      active &&
      active !== document.body &&
      !this.el.container.contains(active)
    ) {
      return;
    }

    if (opener && opener.isConnected) {
      opener.focus();
      if (document.activeElement === opener) return;
    }

    // Fallback: the opener has gone or can't take focus.
    if (this.options.button && this.el.button) {
      this.el.button.focus();
    }
  }

  _render() {
    const fragment = document.createDocumentFragment();

    // Floating button.
    if (this.options.button) {
      const btn = document.createElement("knowbot-button");
      btn.id = this.id.button;
      btn.setAttribute("role", "button");
      btn.setAttribute("tabindex", "0");
      const ariaLabel = this._buttonAriaLabel();
      if (ariaLabel) btn.setAttribute("aria-label", ariaLabel);
      btn.setAttribute("aria-haspopup", "dialog");
      btn.setAttribute("aria-expanded", "false");
      btn.setAttribute("aria-controls", this.id.iframeWrapper);
      // No shadow, see README.
      btn.style.setProperty("box-shadow", "none", "important");
      const span = document.createElement("span");
      span.textContent = this.options.button;
      btn.appendChild(span);
      fragment.appendChild(btn);
    }

    // Iframe wrapper and close button.
    const container = document.createElement("div");
    container.id = this.id.container;
    container.style.display = "none";
    const iframeWrapper = document.createElement("div");
    iframeWrapper.id = this.id.iframeWrapper;
    const closeBtn = document.createElement("knowbot-button");
    closeBtn.id = this.id.closeButton;
    closeBtn.setAttribute("role", "button");
    closeBtn.setAttribute("tabindex", "0");
    closeBtn.style.display = "none";
    closeBtn.setAttribute("aria-label", this.options.iframeCloseAriaLabel);
    closeBtn.innerHTML = `<svg aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M10.5859 12L2.79297 4.20706L4.20718 2.79285L12.0001 10.5857L19.793 2.79285L21.2072 4.20706L13.4143 12L21.2072 19.7928L19.793 21.2071L12.0001 13.4142L4.20718 21.2071L2.79297 19.7928L10.5859 12Z"></path></svg>`;
    iframeWrapper.appendChild(closeBtn);
    // Timeout warning, shown before the chat is cleared: inside the chat
    // panel if it's open, otherwise on the page, see _showTimeoutWarning.
    const warning = document.createElement("div");
    warning.id = this.id.timeoutWarning;
    warning.setAttribute("role", "dialog");
    warning.setAttribute("aria-labelledby", this.id.timeoutText);
    warning.hidden = true;
    const warningText = document.createElement("div");
    warningText.id = this.id.timeoutText;
    warningText.textContent = this.options.timeoutWarningText;
    const warningActions = document.createElement("div");
    warningActions.className = "knowbot-timeout-actions";
    const warningBtn = document.createElement("knowbot-button");
    warningBtn.id = this.id.timeoutButton;
    warningBtn.setAttribute("role", "button");
    warningBtn.setAttribute("tabindex", "0");
    warningBtn.textContent = this.options.timeoutButtonText;
    const warningClose = document.createElement("knowbot-button");
    warningClose.id = this.id.timeoutClose;
    warningClose.setAttribute("role", "button");
    warningClose.setAttribute("tabindex", "0");
    warningClose.textContent = this.options.timeoutCloseText;
    warningActions.append(warningBtn, warningClose);
    warning.append(warningText, warningActions);
    iframeWrapper.appendChild(warning);
    // Invisible focus guard after the iframe: catches Tab out of the chat
    // and wraps focus back to Close. The iframe is inserted before it.
    const focusGuard = document.createElement("span");
    focusGuard.id = this.id.focusGuard;
    focusGuard.setAttribute("tabindex", "-1");
    iframeWrapper.appendChild(focusGuard);
    container.appendChild(iframeWrapper);
    fragment.appendChild(container);

    // CSS custom properties.
    const style = document.createElement("style");
    style.textContent = `
      #knowbot-button,
      #knowbot-timeout {
        --knowbot-button-bg-color: ${this.options.buttonBgColor};
        --knowbot-button-bg-color-hover: ${this.options.buttonBgColorHover};
        --knowbot-button-text-color: ${this.options.buttonTextColor};
        --knowbot-button-text-color-hover: ${this.options.buttonTextColorHover};
        --knowbot-button-font-family: ${this.options.buttonFontFamily};
        --knowbot-button-font-weight: ${this.options.buttonFontWeight};
        --knowbot-button-font-size: ${this.options.buttonFontSize};
        --knowbot-button-font-size-large: ${this.options.buttonFontSizeLarge};
        --knowbot-button-line-height: ${this.options.buttonLineHeight};
        --knowbot-button-border-width: ${this.options.buttonBorderWidth};
        --knowbot-button-border-color: ${this.options.buttonBorderColor};
        --knowbot-button-border-color-hover: ${this.options.buttonBorderColorHover};
        --knowbot-button-border-radius: ${this.options.buttonBorderRadius};
        --knowbot-button-padding: ${this.options.buttonPadding};
        --knowbot-button-distance-bottom: ${this.options.buttonDistanceBottom};
        --knowbot-button-distance-right: ${this.options.buttonDistanceRight};
        --knowbot-button-opacity: ${this.options.buttonOpacity};
        --knowbot-button-opacity-hover: ${this.options.buttonOpacityHover};
      }

      #knowbot-iframe-wrapper,
      #knowbot-timeout {
        --knowbot-iframe-width: ${this.options.iframeWidth};
        --knowbot-iframe-border-color: ${this.options.iframeBorderColor};
        --knowbot-iframe-border-radius: ${this.options.iframeBorderRadius};
        --knowbot-iframe-box-shadow: ${this.options.iframeBoxShadow};
        --knowbot-iframe-opacity: ${this.options.iframeOpacity};
      }
    `;
    fragment.appendChild(style);

    document.body.appendChild(fragment);
  }

  _buttonAriaLabel() {
    // The button's accessible name must include its visible text, so voice
    // control users can say the words they see (WCAG 2.2 SC 2.5.3 Label in
    // Name). By default no aria-label is set and the visible text is used.
    const custom = (this.options.buttonAriaLabel || "").trim();
    if (!custom) return "";

    // Compare whole words, ignoring case, spacing and punctuation, so "Ask Me !"
    // matches "Ask me - chat with us" but "Ask" doesn't match "task".
    const normalise = (text) =>
      text
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, " ")
        .trim();
    const visible = normalise(this.options.button);

    // No visible words (e.g. emoji only): the custom label is the only name.
    if (!visible) return custom;

    if (` ${normalise(custom)} `.includes(` ${visible} `)) return custom;

    console.warn(
      `Knowbot: Option "buttonAriaLabel" must include the button's visible text ("${this.options.button}"), ideally at the start, so voice control users can say the words they see (WCAG 2.2 Success Criterion 2.5.3 Label in Name). It will be ignored and the visible text used instead.`,
    );
    return "";
  }

  _updateActiveClass() {
    const shouldBeActive =
      this.isOpen ||
      (this._checkScrollConditions() && !this._isCurrentPathExcluded());

    // Only modify DOM if state actually changed.
    if (shouldBeActive && !this._bodyClassList.contains("knowbot-active")) {
      this._bodyClassList.add("knowbot-active");
    } else if (
      !shouldBeActive &&
      this._bodyClassList.contains("knowbot-active")
    ) {
      this._bodyClassList.remove("knowbot-active");
    }
  }

  _checkScrollConditions() {
    // Cache scroll condition results to avoid repeated calculations.
    const currentScroll = window.pageYOffset;
    const currentHeight = window.innerHeight;

    return (
      currentScroll >= this.options.buttonConditionScrollDistance ||
      currentHeight >= this.options.buttonConditionWindowMinHeight
    );
  }

  _isCurrentPathExcluded() {
    // Check if current URL path is in excludePaths array.
    if (
      !this.options.excludePaths ||
      !Array.isArray(this.options.excludePaths)
    ) {
      return false;
    }

    const currentPath = window.location.pathname;
    return this.options.excludePaths.some((excludePath) => {
      // Support both exact matches and wildcard patterns.
      if (excludePath.endsWith("*")) {
        return currentPath.startsWith(excludePath.slice(0, -1));
      }
      return currentPath === excludePath;
    });
  }

  _startOrResetTimer() {
    clearTimeout(this.timer);
    clearTimeout(this._expiryTimer);
    this._expiryTimer = undefined;
    this._hideTimeoutWarning();
    this.timer = setTimeout(
      () => this._timeoutWarning(),
      this.timeoutDuration - this.timeoutWarningDuration,
    );
  }

  _timeoutWarning() {
    // Warn whether the chat is open or closed, as either way the conversation
    // will be cleared. Not needed if closing the chat already cleared it.
    if (this.isOpen || !this.options.iframeResetOnClose) {
      this._showTimeoutWarning();
    }

    // The final timeout is counted from when the warning appears, so the
    // full warning time is given even if the device was asleep.
    this._expiryTimer = setTimeout(() => {
      // On timeout clear iframe connection and close Knowbot.
      this._resetIframe();
      if (this.isOpen) {
        this._closeKnowbot();
      } else {
        this._hideTimeoutWarning();
      }
    }, this.timeoutWarningDuration);
  }

  _showTimeoutWarning() {
    const warning = this.el.timeoutWarning;
    this._warningShown = true;
    this._focusBeforeWarning = document.activeElement;

    if (this.isOpen) {
      // In the chat panel. Move focus to Keep chat, so keyboard and screen
      // reader users are told about the warning and can act on it straight
      // away. The role is dialog rather than alertdialog, as alertdialog is
      // meant for modal dialogs and the chat can still be used behind this
      // one. Orca also reads an alertdialog twice: when it appears, and again
      // when focus moves into it.
      warning.setAttribute("role", "dialog");
      warning.hidden = false;
      this.el.timeoutButton.focus();
      return;
    }

    // The chat is closed, so the warning is shown on the page, above the
    // floating button if it's showing. Focus isn't moved from the page, so
    // as not to interrupt someone using it. Instead the text is a live region,
    // read out by screen readers. Live regions are only announced reliably if
    // they're on the page before their text is added, so it's added just
    // after. The buttons aren't part of the live region. It uses aria-live
    // without role="alert", as some screen readers read it twice with both,
    // or not at all with only the role (e.g. Orca with Firefox).
    const text = this.el.timeoutText;
    warning.setAttribute("role", "group");
    text.textContent = "";
    text.setAttribute("aria-live", "assertive");
    text.setAttribute("aria-atomic", "true");
    warning.classList.add("knowbot-timeout-page");
    const button = this.el.button;
    const buttonShowing =
      this.options.button && this._bodyClassList.contains("knowbot-active");
    warning.style.setProperty(
      "--knowbot-timeout-offset",
      buttonShowing ? `${button.offsetHeight + 12}px` : "0px",
    );
    warning.hidden = false;
    document.body.appendChild(warning);
    this._warningTextTimer = setTimeout(() => {
      text.textContent = this.options.timeoutWarningText;
    }, 100);
  }

  _hideTimeoutWarning(restoreFocus = true) {
    if (!this._warningShown) return;
    this._warningShown = false;

    // Return focus to where it was before the warning, e.g. the chat, or
    // Close (or the floating button if the chat is closed) if that isn't
    // possible. Browsers can't return focus to the exact control inside the
    // chat, as it's on another domain, and some (e.g. Firefox) won't focus
    // the chat at all, so Close is used instead. Anything typed in the chat
    // is kept either way. Focus moves before the warning is hidden, so it
    // isn't lost to the page.
    const previous = this._focusBeforeWarning;
    this._focusBeforeWarning = null;
    const warning = this.el.timeoutWarning;
    if (restoreFocus && warning.contains(document.activeElement)) {
      if (previous && previous.isConnected && previous !== document.body) {
        previous.focus();
      }
      const active = document.activeElement;
      if (!active || active === document.body || warning.contains(active)) {
        if (this.isOpen) {
          this.el.closeButton.focus();
        } else if (this.options.button) {
          this.el.button.focus();
        }
      }
    }

    // Hide it, and put it back in the chat panel, ready for next time.
    clearTimeout(this._warningTextTimer);
    warning.hidden = true;
    this.el.timeoutText.removeAttribute("aria-live");
    this.el.timeoutText.removeAttribute("aria-atomic");
    this.el.timeoutText.textContent = this.options.timeoutWarningText;
    warning.classList.remove("knowbot-timeout-page");
    this.el.iframeWrapper.insertBefore(warning, this.el.closeButton.nextSibling);
  }

  _resetIframe() {
    if (this.el.iframe) {
      this.el.iframe.src = "about:blank";
    }
  }

  _updateModal() {
    // The open chat is modal when it fills the screen, see _modal.
    const modal = this.isOpen && this._fullScreenQuery.matches;
    if (modal === this._modal) return;
    this._modal = modal;

    if (modal) {
      this.el.iframeWrapper.setAttribute("aria-modal", "true");
      // The guard after the iframe joins the tab order, to keep focus in.
      this.el.focusGuard.setAttribute("tabindex", "0");
      this._makeBackgroundInert();
      // Making the page inert drops focus from anything on it.
      if (!this.el.container.contains(document.activeElement)) {
        this.el.closeButton.focus();
      }
      // Disable background scrolling (Safari-compatible).
      if (this.options.disableBackgroundScrollOnMobile) {
        this._disableBackgroundScroll();
      }
    } else {
      this.el.iframeWrapper.removeAttribute("aria-modal");
      this.el.focusGuard.setAttribute("tabindex", "-1");
      this._restoreBackground();
      this._enableBackgroundScroll();
    }
  }

  _isCoveredBy(target, cover) {
    // True if target is an element on the page with keyboard focus that
    // cover (the chat panel or the floating button) overlaps, even partly.
    // Mouse focus is ignored, as what's clicked is already seen.
    if (
      !(target instanceof Element) ||
      this.el.container.contains(target) ||
      cover.contains(target) ||
      !target.matches(":focus-visible")
    ) {
      return false;
    }
    const area = cover.getBoundingClientRect();
    const rect = target.getBoundingClientRect();
    return (
      area.width > 0 &&
      area.height > 0 &&
      rect.width > 0 &&
      rect.height > 0 &&
      rect.left < area.right &&
      rect.right > area.left &&
      rect.top < area.bottom &&
      rect.bottom > area.top
    );
  }

  _updateButtonCovering(target) {
    // Hide the floating button while it covers the focused element (WCAG 2.2
    // Success Criteria 2.4.11 and 2.4.12, Focus Not Obscured). It's hidden
    // with visibility, which keeps its size and place, so it can still be
    // measured to tell when to show it again.
    if (!this.options.button || !this.el.button) return;
    const covering = this._isCoveredBy(target, this.el.button);
    this.el.button.classList.toggle("knowbot-button-covering", covering);
  }

  _makeBackgroundInert() {
    // Hide the page behind the modal chat from screen readers (aria-hidden)
    // and make it inert, so it can't be focused or clicked. Each element's
    // own aria-hidden and inert are remembered and put back afterwards.
    this._hiddenElements = [];
    Array.from(document.body.children).forEach((el) => {
      if (
        el.id === this.id.container ||
        el.id === this.id.button ||
        el.id === this.id.timeoutWarning ||
        el.tagName === "STYLE" ||
        el.tagName === "SCRIPT"
      ) return;
      this._hiddenElements.push({
        el,
        ariaHidden: el.getAttribute("aria-hidden"),
        inert: el.hasAttribute("inert"),
      });
      el.setAttribute("aria-hidden", "true");
      el.setAttribute("inert", "");
    });
  }

  _restoreBackground() {
    this._hiddenElements.forEach(({ el, ariaHidden, inert }) => {
      if (ariaHidden === null) {
        el.removeAttribute("aria-hidden");
      } else {
        el.setAttribute("aria-hidden", ariaHidden);
      }
      if (!inert) {
        el.removeAttribute("inert");
      }
    });
    this._hiddenElements = [];
  }

  _disableBackgroundScroll() {
    // Update the current scrolling status.
    this._scrollingEnabled = false;

    // Store current scroll position and body styles.
    this._originalScrollY = window.pageYOffset;
    this._originalBodyStyle.position = document.body.style.position;
    this._originalBodyStyle.top = document.body.style.top;
    this._originalBodyStyle.width = document.body.style.width;
    this._originalBodyStyle.overflow = document.body.style.overflow;

    // Apply styles to prevent scrolling (Safari-compatible).
    document.body.style.position = "fixed";
    document.body.style.top = `-${this._originalScrollY}px`;
    document.body.style.width = "100%";
    document.body.style.overflow = "hidden";
  }

  _enableBackgroundScroll() {
    if (!this._scrollingEnabled) {
      // Update the current scrolling status.
      this._scrollingEnabled = true;

      // Restore original body styles.
      document.body.style.position = this._originalBodyStyle.position || "";
      document.body.style.top = this._originalBodyStyle.top || "";
      document.body.style.width = this._originalBodyStyle.width || "";
      document.body.style.overflow = this._originalBodyStyle.overflow || "";

      // Restore scroll position instantly, bypassing any smooth-scroll CSS.
      window.scrollTo({ top: this._originalScrollY, behavior: "instant" });
    }
  }
}

// Default options.
Knowbot.defaults = {
  url: "", // Required server URL.
  button: "Ask Me !", // text or false to disable.
  buttonAriaLabel: "", // Optional accessible name. Must include the visible button text.
  buttonTextColor: "#FFFFFF",
  buttonTextColorHover: "#2F2B36",
  buttonBgColor: "#7B62DF",
  buttonBgColorHover: "#FFFFFF",
  buttonBorderWidth: "1px",
  buttonBorderColor: "#7B62DF",
  buttonBorderColorHover: "#2F2B36",
  buttonBorderRadius: "10px",
  buttonBoxShadow: "none", // Deprecated and ignored.
  buttonFontFamily: "sans-serif",
  buttonFontWeight: "bold",
  buttonFontSize: "16px",
  buttonFontSizeLarge: "18px",
  buttonLineHeight: "1.2",
  buttonPadding: "0.875em 1.3rem 0.825em",
  buttonDistanceBottom: "16px",
  buttonDistanceRight: "16px",
  buttonOpacity: 1,
  buttonOpacityHover: 1,
  buttonConditionWindowMinHeight: 400,
  buttonConditionScrollDistance: 150,
  iframeBorderColor: "#777777",
  iframeBorderRadius: "20px",
  iframeBoxShadow: "0 0.625rem 1.875rem rgba(2, 2, 3, 0.28)",
  iframeCloseAriaLabel: "Close Knowbot",
  iframeTitle: "Knowbot chat assistant",
  iframeAriaLabel: "Knowbot chat assistant",
  timeoutWarningText:
    "This chat, including anything you haven't sent, will be cleared in 2 minutes because it hasn't been used for a while.",
  timeoutButtonText: "Keep chat",
  timeoutCloseText: "Close",
  iframeOpacity: 1,
  iframeResetOnClose: false,
  iframePreconnect: true,
  iframeWidth: "570px",
  disableBackgroundScrollOnMobile: true,
  excludePaths: [], // Array of URL paths where Knowbot should not be active
};

// Support module-based instances.
try {
  if (typeof module !== "undefined" && module.exports) {
    module.exports = Knowbot;
  }
  if (typeof exports !== "undefined") {
    exports.Knowbot = Knowbot;
  }
} catch (e) {
  // Module not required.
}

// Also add to global scope when in browser context.
if (typeof window !== "undefined") {
  window.Knowbot = Knowbot;
}
