<p align="center"><img src="icons/logo.svg" width="96" alt="CableFree logo"></p>
<h1 align="center">CableFree</h1>
<p align="center"><b>Put your laptop or phone on a TV, monitor or another laptop. No HDMI cable, no account.</b></p>
<p align="center"><a href="https://bibek-cse.github.io/cast/"><b>Open CableFree</b></a></p>

## Use it
1. On the TV or second laptop, open `bibek-cse.github.io/cast/tv` in the browser. It shows a six-character code.
2. On your laptop or phone, open `bibek-cse.github.io/cast` and type the code, or scan the QR square.
3. Choose what to show.

If the TV supports Google Cast, Miracast or AirPlay, you don't need to open anything on it. The page tells you which buttons to press for your device.

## What each device can send
| | Whole screen | Photos and videos | Camera |
|---|---|---|---|
| Laptop (Chrome, Edge, Firefox, Safari) | Yes | Yes | Yes |
| Android, iPhone | Through the phone's own mirroring | Yes | Yes |

Phone browsers don't allow web pages to capture the phone's screen. System sound works in Chrome and Edge.

## Limits
- A monitor that is only powered on has no radio. It needs a Chromecast, Miracast adapter, Apple TV or old laptop attached.
- Both devices need internet to connect. The picture then travels directly between them where the network allows, otherwise through an encrypted relay.
- Netflix, Prime Video and similar services show black when captured.

## How it works
Static site: WebRTC for the picture, [PeerJS](https://peerjs.com) (MIT) and its free public server to introduce the devices, [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT) for the QR square. Font: Bricolage Grotesque (OFL).

## Publish
Settings, Pages, Deploy from a branch, `main`, `/ (root)`.
