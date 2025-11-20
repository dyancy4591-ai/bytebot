# Fix for GitHub Issue #117: noVNC Secure Context (TLS) Warning

## Problem
When running Bytebot locally (e.g., in a Proxmox Ubuntu VM) over HTTP, users see the warning:
```
noVNC requires a secure context (TLS). Expect crashes!
```

This warning appears because noVNC detects it's running in a non-secure context (HTTP instead of HTTPS), which can limit access to certain browser APIs.

## Root Cause
The `websockify` command in the supervisor configuration was running without the `--web` flag, which:
- Doesn't serve the noVNC static files properly
- May trigger secure context warnings in the browser
- Can cause authentication issues in local environments

## Solution
Updated the websockify command in `packages/bytebotd/root/etc/supervisor/conf.d/supervisord.conf` to include the `--web` flag:

### Before:
```ini
[program:websockify]
command=websockify 6080 localhost:5900
```

### After:
```ini
[program:websockify]
command=websockify --web /opt/noVNC 6080 localhost:5900
```

## What This Does
- `--web /opt/noVNC`: Serves noVNC static files and disables token authentication
- This is the standard configuration for local/development environments
- Allows websockify to work properly over HTTP without TLS
- Removes the secure context requirement for basic VNC functionality

## Testing the Fix

### 1. Rebuild the Docker Image
```bash
cd /vercel/sandbox
docker-compose -f docker/docker-compose.yml build bytebot-desktop
```

### 2. Start the Services
```bash
docker-compose -f docker/docker-compose.yml up -d
```

### 3. Verify the Fix
1. Open your browser and navigate to: `http://localhost:9990/vnc`
2. Check the browser console (F12) - you should NOT see the "noVNC requires a secure context" warning
3. Verify the VNC connection works properly
4. Test mouse and keyboard interactions with the desktop

## Additional Notes

### For Production Deployments
For production environments, it's recommended to:
1. Use HTTPS with proper TLS certificates
2. Configure a reverse proxy (nginx, traefik) with SSL termination
3. Use secure WebSocket connections (wss://)

### For Local Development
The current fix is perfect for:
- Local development environments
- Internal network deployments
- Testing and development in VMs (like Proxmox)
- Situations where TLS is not required

## Files Changed
- `packages/bytebotd/root/etc/supervisor/conf.d/supervisord.conf`

## Related Configuration
The VNC viewer component already has the correct configuration in `packages/bytebot-ui/src/components/vnc/VncViewer.tsx`:
```typescript
rfbOptions={{
  secure: false,  // Allows non-TLS connections
  shared: true,
  wsProtocols: ["binary"],
}}
```

This ensures the client-side is properly configured to work with HTTP connections.
