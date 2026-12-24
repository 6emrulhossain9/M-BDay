let cachedSoftwareGl: boolean | null = null;
let cachedWebGlAvailable: boolean | null = null;

export function isWebGlAvailable(): boolean {
  if (cachedWebGlAvailable !== null) return cachedWebGlAvailable;
  if (typeof document === 'undefined') {
    cachedWebGlAvailable = false;
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');
    cachedWebGlAvailable = Boolean(gl);
    if (gl && 'getExtension' in gl) {
      const ext = (gl as WebGLRenderingContext).getExtension(
        'WEBGL_lose_context',
      );
      ext?.loseContext();
    }
    return cachedWebGlAvailable;
  } catch {
    cachedWebGlAvailable = false;
    return false;
  }
}

/**
 * Detect software WebGL rasterizers (SwiftShader, llvmpipe, WARP) from the
 * renderer string so we can tune pixel ratio, shadows, multi-pass effects,
 * and frame pacing without changing scene content or layout.
 */
export function isSoftwareGl(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') {
    cachedSoftwareGl = true;
    return true;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(
      gpu,
    );
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = true;
    return true;
  }
}
