# Knowbot - AI for nonprofits

## Installation

Getting Knowbot onto your website is simple! You'll add a few lines of code to your website's HTML.

**1. Link the Stylesheet**: This tells the browser how Knowbot should look. Add this line inside the `<head>` section of your HTML:
```
<!-- Knowbot CSS (from CDN) -->
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/DigitalGdn/Knowbot/knowbot.min.css" media="screen">
```

**2. Include the JavaScript**: This adds Knowbot's functionality. Add this line, also preferably within `<head>` (or before your closing `</body>` tag, but before the configuration script below):
```
<!-- Knowbot JavaScript (from CDN) -->
<script type="module" src="https://cdn.jsdelivr.net/gh/DigitalGdn/Knowbot/knowbot.min.js"></script>
```

**3. Configure Knowbot**: This is where you tell Knowbot how to behave and look on your site. Add the following `<script>` block. You can place this within your `<head>` (as shown in [example.html](example.html) or just before your closing `</body>` tag, but it must come after you've included knowbot.js.
```
<!-- Knowbot Configuration -->
<script type="module">
    // This creates your Knowbot
    const knowbot = new Knowbot({
        // === YOUR CONFIGURATION OPTIONS GO HERE ===
        // You MUST provide the 'url'
        url: "Server URL provided by MHF",

        // --- Optional settings below ---
        // Example: Change the button text
        // button: "Ask Us Anything!",

        // Example: Change the button's background color
        // buttonBgColor: "blue",

        // Example: Disable the button on your /admin pages
        // excludePaths: ["/admin/*"]

        // Add more options from the table below, separated by commas
    });
</script>
```

#### How to Add Your Configuration Options:

- Look at the [configuration options table](#configuration-options) further down this page.
- To use an option, add it inside the curly braces `{ ... }` after `new Knowbot(`.
- Each option is a key: value pair (e.g., `button: "Help"`).
- Separate multiple options with a comma (`,`).
- Strings (text) need to be in quotes (e.g., `"Ask Me !"` or `'#FF0000'`).
- Booleans are `true` or `false` (without quotes).
- Numbers are written directly (e.g., `400`).
- Arrays (lists) are in square brackets [] (e.g., `['/contact', '/about']`).

#### Important for Rookies:

- The url option is required. You'll get this from MHF.
- If you don't specify an optional setting, Knowbot will use its default value (see the "Default" column in the table).
- JavaScript is case-sensitive! `buttonTextColor` (correct) is different from `buttontextcolor` (incorrect).
- Make sure your CDN links for knowbot.css and knowbot.js are correct.

## Ways users can launch Knowbot

You can use one or both of the following methods:

### 1. Floating button (automatic/default)

An 'Ask Me' floating button is displayed in the bottom right of the screen by default. [Configuration options](#configuration-options) let you easily customise or disable this.

### 2. Button/link (custom)

You can add your own link or button to your website header or page content.

To connect it to Knowbot assign the class `.knowbot` or set the link to `#knowbot`.

We handle the logic but the styling of the button is up to you.

## Configuration options

Please note that only `url` is required. The script will 'just work', only add other options if you need to customise the default behaviour.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `url` | `url` | `''` | Server URL (provided by MHF) - **Required** |
| `button` | `string` \| `boolean` | `'Ask Me !'` | Text to show in the floating button or false to disable |
| `buttonAriaLabel` | `string` | `''` | Optional accessible name for the button, read by screen readers instead of its visible text. It must include the visible button text, ideally at the start, otherwise it is ignored. See [Why must the button's accessible name include its visible text?](#why-must-the-buttons-accessible-name-include-its-visible-text) |
| `buttonTextColor` | `string` | `'#ffffff'` | Button text colour |
| `buttonTextColorHover` | `string` | `'#2f2b36'` | Button text colour on hover |
| `buttonBgColor` | `string` | `'#7B62DF'` | Button background colour |
| `buttonBgColorHover` | `string` | `'#f7f7f7'` | Button background colour on hover |
| `buttonBorderWidth` | `string` | `'1px'` | Button border width |
| `buttonBorderColor` | `string` | `'#7B62DF'` | Button border colour |
| `buttonBorderColorHover` | `string` | `'#2f2b36'` | Button border colour on hover |
| `buttonBorderRadius` | `string` | `'10px'` | Button border radius |
| `buttonBoxShadow` | `string` | `'none'` | Deprecated and ignored. See [FAQ](#why-doesnt-the-floating-button-have-a-shadow) |
| `buttonFontFamily` | `string` | `'sans-serif'` | Button font family, e.g. `'inherit'` to use your page body font |
| `buttonFontWeight` | `string` | `'bold'` | Button font weight, e.g. 'bold', '600' |
| `buttonFontSize` | `string` | `'16px'` | Button font size for small/medium screens |
| `buttonFontSizeLarge` | `string` | `'18px'` | Button font size for large screens |
| `buttonLineHeight` | `string` | `'1.2'` | Button line height |
| `buttonPadding` | `string` | `'0.875em 1.3rem 0.825em'` | Button padding |
| `buttonDistanceRight` | `string` | `'16px'` | Button distance from right of screen |
| `buttonDistanceBottom` | `string` | `'16px'` | Button distance from bottom of screen |
| `buttonOpacity` | `number` | `1` | iframe opacity between 0.8 and 1 |
| `buttonOpacityHover` | `number` | `1` | iframe opacity between 0.8 and 1 |
| `buttonConditionWindowMinHeight` | `number` | `400` | The window has to be at least this tall to show the floating button |
| `buttonConditionScrollDistance` | `number` | `150` | Show floating button after a certain scroll position |
| `iframeBorderColor` | `string` | `'#777777'` | iframe border colour |
| `iframeBorderRadius` | `string` | `'20px'` | iframe border radius |
| `iframeBoxShadow` | `string` | `'0 0.625rem 1.875rem rgba(2, 2, 3, 0.28)'` | iframe box shadow |
| `iframeCloseAriaLabel` | `string` | `'Close Knowbot'` | Screen reader label for the close button (read by screen readers, not visible) |
| `iframeTitle` | `string` | `'Knowbot chat assistant'` | Title attribute on the iframe (read by screen readers to identify the chat panel) |
| `iframeAriaLabel` | `string` | `'Knowbot chat assistant'` | Screen reader label for the chat panel dialog |
| `iframeOpacity` | `number` | `1` | iframe opacity between 0.95 and 1 |
| `iframeResetOnClose` | `boolean` | `false` | Whether to reset the iframe on close |
| `iframePreconnect` | `boolean` | `true` | Preconnect to the iframe's server on hover/focus/touch of the launch button, or on the page's first scroll/touch, to warm the connection ahead of time. |
| `timeoutWarningText` | `string` | `'This chat, including anything you haven't sent, will be cleared in 2 minutes because it hasn't been used for a while.'` | Timeout warning text, e.g. for translation. It's shown whether the chat is open or closed, so should suit both. See [Why does the chat close after an hour?](#why-does-the-chat-close-after-an-hour) |
| `timeoutButtonText` | `string` | `'Keep chat'` | Text of the button in the timeout warning that keeps the chat for another hour |
| `timeoutCloseText` | `string` | `'Close'` | Text of the button that closes the timeout warning without keeping the chat |
| `excludePaths` | `string[]` | `[]` | Disable Knowbot on certain pages |

## FAQs

### Can I use my existing CSS variables for colours?

Yes, you can pass these as a string for example `'var(--accent)'`.

### Can I disable Knowbot on certain pages?

Yes, pass an array of paths to `excludePaths` to disable Knowbot on certain pages. You can use `*` for wildcard matching at the end of the path. For example `['/example/*']` to disable Knowbot on a parent page and its sub-pages. To add an additional exclusion, an example would be `['/example/*', '/another-example/*']`.

### Why doesn't the floating button have a shadow?

A shadow on the floating 'Ask Me' button triggers a display issue in iPhone Safari (iOS 26). When scrolling, a solid strip appears above and below Safari's bottom address bar instead of the page showing blurred behind it. Knowbot no longer supports adding a shadow and sets it to none.

### Why must the button's accessible name include its visible text?

People who use voice control activate buttons by saying the words they see, for example "click Ask Me". That only works if the button's accessible name includes its visible text (WCAG 2.2 Success Criterion 2.5.3, Label in Name). By default the button's accessible name is its visible text. If you set `buttonAriaLabel`, include the visible text, ideally at the start, for example `button: "Ask Me !"` with `buttonAriaLabel: "Ask me a question about our services"`. If it doesn't include the visible text, it's ignored, the visible text is used instead, and a warning appears in the browser console.

### Why does the chat close after an hour?

To reduce load on the Knowbot server, a chat that hasn't been used for an hour is closed and its conversation cleared. A warning appears two minutes before, with a button to keep the chat for another hour, and one to close the warning. This meets WCAG 2.2 Success Criterion 2.2.1, Timing Adjustable. If the chat is open, the warning appears in it. If the chat is closed, the warning appears on the page above the floating button, and screen readers read it out without moving focus. Escape also closes the warning when the chat is closed.

### Why should I use the CDN URL to host the CSS and javascript?

We are using a CDN (Content Delivery Network) called jsDelivr to host the CSS and javascript files. This improves performance and makes installation very simple. Please note that this is a requirement for using Knowbot and helps ensure you are using the latest version.

### I have a question, how should I contact you?

Please visit [knowbot.uk](https://www.knowbot.uk]) and use the contact form.
