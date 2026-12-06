# @capgo/capacitor-mux-player

Play Mux videos in your Capacitor app with the native Mux Player SDKs on iOS and Android, including Mux Data playback analytics.

<a href="https://capgo.app/?ref=plugin_mux_player"><img src="https://capgo.app/readme-banner.svg?repo=Cap-go/capacitor-mux-player" alt="Capgo - Build Capacitor apps with AI, ship updates instantly" /></a>

<div align="center">
  <p><b>Capgo</b>: push fixes to your Capacitor users in minutes, build signed iOS and Android apps without a Mac, and roll back in one click.</p>
  <h2><a href="https://capgo.app/register/?ref=plugin_mux_player">➡️ Get started for free</a></h2>
  <p>14-day unlimited free trial. No credit card required</p>
</div>

> 🤖 **Building with an AI coding agent?** Install [Capgo skills](https://capgo.app/skills/?ref=plugin_mux_player) so Claude Code, Codex, Cursor, Copilot, or Gemini CLI know how to install and use `@capgo/capacitor-mux-player` in your Capacitor app: `npx skills add Cap-go/capgo-skills`. Then ask your agent: *"Add @capgo/capacitor-mux-player to my Capacitor app and wire it up."* [Agent setup guides](https://capgo.app/agents/?ref=plugin_mux_player) · [Hosted MCP](https://capgo.app/docs/ai/mcp/?ref=plugin_mux_player)

<p align="center">
  <img src="https://raw.githubusercontent.com/Cap-go/capacitor-mux-player/main/assets/github-social-preview.png" alt="@capgo/capacitor-mux-player for Capacitor apps" width="300" />
</p>

## Built and maintained with AI

We build, improve and fix our plugins with heavy use of AI, so issues usually get fixed in under a day and pull requests get feedback the same day. A human still reviews, tests and merges 50+ pull requests daily.

- Most plugin issues get a fix pull request the same day, often within a couple of hours, and are usually resolved in one to two days.
- Every pull request goes through our AI review system, usually within minutes.
- Our AI pre-checks tests, code review, conventions and security, then a human reviews, tests and merges.
- A human, Martin, reviews, tests and merges 50+ pull requests every day.
- In the last 90 days, 95% of plugin issues were resolved.

[Learn more about how we build with AI](https://capgo.app/docs/plugins/ai-engineering/)

## Key features

- **Foldable ready**: tested on iPhone Duo. See [Foldables, tablets and split screen](#foldables-tablets-and-split-screen).
- **Fullscreen playback**: `play()` opens the native Mux Player with a playback ID.
- **Dismiss**: `dismiss()` closes the player.
- **State**: `isActive()` reports whether the player is showing.
- **Native SDKs**: Mux Player Swift on iOS and the Mux Player Android SDK, with Mux Data stats.
- **Platforms**: iOS, Android and Web. Web provides a basic fallback player.

## Documentation

The most complete doc is available here: https://capgo.app/docs/plugins/mux-player/

## Compatibility

| Plugin version | Capacitor compatibility | Maintained |
| -------------- | ----------------------- | ---------- |
| v9.\*.\* | v9.\*.\* | ✅ |
| v8.\*.\* | v8.\*.\* | On demand |
| v7.\*.\*       | v7.\*.\*                | On demand   |
| v6.\*.\*       | v6.\*.\*                | ❌          |
| v5.\*.\*       | v5.\*.\*                | ❌          |

> **Note:** The major version of this plugin follows the major version of Capacitor. Use the version that matches your Capacitor installation (e.g., plugin v9 for Capacitor 9). Only the latest major version is actively maintained.

## Migrating from v8 to v9

v9 of `@capgo/capacitor-mux-player` targets Capacitor 9. Update Capacitor and this plugin together, then sync the native projects:

```bash
npm install @capacitor/core@^9.0.0 @capacitor/cli@^9.0.0 @capacitor/ios@^9.0.0 @capacitor/android@^9.0.0 @capgo/capacitor-mux-player@^9.0.0
npx cap sync
```

Capacitor 9 needs Node.js 24+, iOS 16+ (Xcode 27) and Android minSdk 26 / compileSdk 37. Follow the official [Capacitor 9 update guide](https://capacitorjs.com/docs/updating/9-0) for the app side changes.

No plugin API was removed: the JavaScript API of v9 is the same as v8.

## Foldables, tablets and split screen

The player re-lays out when the device folds or unfolds, and playback position and play state are kept.

- **iPhone Duo**: tested on the iPhone Duo simulator (iOS 27.2) on the folded cover screen, the unfolded inner screen, and through a live fold and unfold.
- **Android foldables (Galaxy Z Fold, Pixel Fold), tablets and multi-window**: if a fold recreates the player screen, playback resumes where it was instead of restarting.

## Install

You can use our AI-Assisted Setup to install the plugin. Add the Capgo skills to your AI tool using the following command:

```bash
npx skills add https://github.com/cap-go/capacitor-skills --skill capacitor-plugins
```

Then use the following prompt:

```text
Use the `capacitor-plugins` skill from `cap-go/capacitor-skills` to install the `@capgo/capacitor-mux-player` plugin in my project.
```

If you prefer Manual Setup, install the plugin by running the following commands and follow the platform-specific instructions below:

```bash
npm install @capgo/capacitor-mux-player
npx cap sync
```

### iOS setup

- Requires iOS 15 or newer.
- Add the Swift package `https://github.com/muxinc/mux-player-swift` to your Xcode workspace so that the `MuxPlayerSwift` module is available at build time.
- If you manage native dependencies through CocoaPods, prefer integrating this plugin via Swift Package Manager or add the Mux package manually to your app target.

### Android setup

- Gradle pulls the player from the Mux artifactory (`https://muxinc.jfrog.io/artifactory/default-maven-release-local`). Ensure your corporate proxy allows downloads from that host.
- `npx cap sync android` adds the Mux Maven repository to `android/build.gradle` automatically. If Capacitor lifecycle hooks are disabled in your project, add that repository manually to the root Gradle configuration (`android/build.gradle`).
- The plugin uses Kotlin 2.2.20 and resolves Media3 transitively through the Mux artifact.
- Android apps targeting SDK 33 or newer will also see `android.permission.POST_NOTIFICATIONS` merged from this library. The plugin does not request notifications at runtime; the manifest entry prevents Android lint failures caused by Mux's Glide `NotificationTarget` dependency. If your app does not need that permission, remove it from your app manifest with:

```xml
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools">
    <uses-permission
        android:name="android.permission.POST_NOTIFICATIONS"
        tools:node="remove" />
</manifest>
```

### Web setup

- The plugin bundles `@mux/mux-player` and renders the video in a fullscreen overlay. The player automatically injects a close affordance for desktop and mobile browsers.

## API

<docgen-index>

* [`play(...)`](#play)
* [`dismiss()`](#dismiss)
* [`isActive()`](#isactive)
* [`removeAllListeners()`](#removealllisteners)
* [`addListener(E, ...)`](#addlistenere-)
* [Interfaces](#interfaces)

</docgen-index>

<docgen-api>
<!--Update the source file JSDoc comments and rerun docgen to update the docs below-->

### play(...)

```typescript
play(options: MuxPlayOptions) => Promise<void>
```

Launch the native Mux Player in fullscreen and begin playback.

| Param         | Type                                                      |
| ------------- | --------------------------------------------------------- |
| **`options`** | <code><a href="#muxplayoptions">MuxPlayOptions</a></code> |

--------------------


### dismiss()

```typescript
dismiss() => Promise<void>
```

Dismiss the player if it is visible.

--------------------


### isActive()

```typescript
isActive() => Promise<{ active: boolean; }>
```

Returns whether the player is currently being displayed.

**Returns:** <code>Promise&lt;{ active: boolean; }&gt;</code>

--------------------


### removeAllListeners()

```typescript
removeAllListeners() => Promise<void>
```

Remove all event listeners registered on the plugin instance.

--------------------


### addListener(E, ...)

```typescript
addListener<E extends keyof MuxPlayerEvents>(eventName: E, listenerFunc: (event: MuxPlayerEvents[E]) => void) => Promise<PluginListenerHandle>
```

Listen to player lifecycle or playback events emitted by the plugin.

| Param              | Type                                                |
| ------------------ | --------------------------------------------------- |
| **`eventName`**    | <code>E</code>                                      |
| **`listenerFunc`** | <code>(event: MuxPlayerEvents[E]) =&gt; void</code> |

**Returns:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### Interfaces


#### MuxPlayOptions

| Prop                   | Type                 | Description                                                                          |
| ---------------------- | -------------------- | ------------------------------------------------------------------------------------ |
| **`playbackId`**       | <code>string</code>  | The playback ID of the asset you want to stream.                                     |
| **`playbackToken`**    | <code>string</code>  | Provide a JSON web token generated for signed playback policies.                     |
| **`drmToken`**         | <code>string</code>  | Provide a JSON web token generated for DRM playback policies.                        |
| **`customDomain`**     | <code>string</code>  | Override the default Mux playback domain (e.g. `stream.example.com`).                |
| **`autoPlay`**         | <code>boolean</code> | Auto-play when the player becomes visible. Defaults to true.                         |
| **`startTime`**        | <code>number</code>  | Start playback from the provided time (in seconds).                                  |
| **`poster`**           | <code>string</code>  | Provide a poster image URL to display before playback begins.                        |
| **`title`**            | <code>string</code>  | Provide a custom title to surface in native player chrome when available.            |
| **`subtitle`**         | <code>string</code>  | Provide a subtitle or description to surface in native player chrome when available. |
| **`muted`**            | <code>boolean</code> | Set to true to keep the video muted when playback starts.                            |
| **`environmentKey`**   | <code>string</code>  | Mux Data environment key used for analytics. If omitted, the SDK default is used.    |
| **`playerName`**       | <code>string</code>  | Provide an explicit player name for analytics. Defaults to a generated name.         |
| **`enableSmartCache`** | <code>boolean</code> | Enable smart caching when the underlying SDK supports it.                            |
| **`debug`**            | <code>boolean</code> | Enable verbose logging in native SDKs where available.                               |


#### PluginListenerHandle

| Prop         | Type                                      |
| ------------ | ----------------------------------------- |
| **`remove`** | <code>() =&gt; Promise&lt;void&gt;</code> |


#### MuxPlayerEvents

| Prop                  | Type                                  | Description                                                  |
| --------------------- | ------------------------------------- | ------------------------------------------------------------ |
| **`ready`**           | <code>{ playerName?: string; }</code> | Fired when the underlying player is ready to begin playback. |
| **`play`**            | <code>void</code>                     | Fired when playback starts or resumes.                       |
| **`pause`**           | <code>void</code>                     | Fired when playback pauses.                                  |
| **`ended`**           | <code>void</code>                     | Fired when playback ends.                                    |
| **`error`**           | <code>{ message: string; }</code>     | Fired when an unrecoverable error occurs.                    |
| **`playerDismissed`** | <code>void</code>                     | Fired when the fullscreen player is closed.                  |

| Method               | Signature                                    | Description                             |
| -------------------- | -------------------------------------------- | --------------------------------------- |
| **getPluginVersion** | () =&gt; Promise&lt;{ version: string; }&gt; | Get the native Capacitor plugin version |

</docgen-api>
