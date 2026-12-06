// O Prism do React Bits (MIT + Commons Clause, a exceção decidida por Matthew: changelog, 2026-10-29), portado para
// WebGL2 puro, sem o ogl e sem o React, só com os valores da decisão (r) do ui-ux.md §7.7: gira em 3D a 0,25, no
// espectro original, resolução 0,4, a luz como tinta no claro. O shader e as contas são os do original

const VERTICES = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAGMENTOS = `#version 300 es
precision highp float;
uniform vec2 uResolution; uniform mat3 uRay; uniform float uGlow; uniform float uColorFreq; uniform float uCenterShift;
uniform float uInvBaseHalf; uniform float uInvHeight; uniform float uMinAxis; uniform float uPxScale;
uniform float uSaturation; uniform float uLight;
out vec4 outColor;
const vec4 PHASE_COS = vec4(1.0, 0.5403023058681398, -0.4161468365471424, -0.9899924966004454);
const vec4 PHASE_SIN = vec4(0.0, 0.8414709848078965, 0.9092974268256817, 0.1411200080598672);
float pyramid(vec3 p) {
  vec3 q = vec3(abs(p.x) * uInvBaseHalf, abs(p.y) * uInvHeight, abs(p.z) * uInvBaseHalf);
  return max((q.x + q.y + q.z - 1.0) * uMinAxis * 0.5773502691896258, -p.y);
}
vec3 grade(vec3 col) {
  col = clamp(col, 0.0, 1.0);
  float L = dot(col, vec3(0.2126, 0.7152, 0.0722));
  return clamp(mix(vec3(L), col, uSaturation), 0.0, 1.0);
}
void main() {
  vec2 f = (gl_FragCoord.xy - 0.5 * uResolution) * uPxScale;
  vec3 origin = uRay * vec3(f, 0.0);
  vec3 axis = uRay[2];
  float z = 5.0;
  vec4 o = vec4(0.0);
  for (int i = 0; i < 100; i++) {
    vec3 p = origin + axis * z;
    float d = 0.1 + 0.2 * abs(pyramid(p + vec3(0.0, uCenterShift, 0.0)));
    z -= d;
    float phase = (p.y + z) * uColorFreq;
    o += (sin(phase) * PHASE_COS + cos(phase) * PHASE_SIN + 1.0) / d;
  }
  vec4 raw = o * o * uGlow / 1e5;
  vec4 e = exp(2.0 * raw);
  vec4 mapped = (e - 1.0) / (e + 1.0);
  if (uLight > 0.5) {
    float peak = max(raw.r, max(raw.g, raw.b));
    vec3 ink = pow(grade(raw.rgb / max(peak, 1e-6)), vec3(1.5)) * 0.86;
    float cover = clamp(max(mapped.r, max(mapped.g, mapped.b)) * mapped.a * 0.95, 0.0, 1.0);
    outColor = vec4(ink * cover, cover);
  } else {
    outColor = vec4(grade(mapped.rgb) * mapped.a, mapped.a);
  }
}`;

const AJUSTES = {
    altura: 4.1,
    base: 6.7,
    brilho: 1.3,
    escala: 3.6,
    frequenciaDaCor: 2.5,
    saturacao: 1.5,
    velocidade: 0.25,
    forcaDoCursor: 0.7,
    inercia: 0.11,
    resolucao: 0.4,
};
const SEGUNDOS_DA_ENTRADA = 1.4;

type Matriz = [number, number, number, number, number, number, number, number, number];

// A matriz 3×3 (por coluna, como o WebGL lê) da rotação por guinada, arfagem e rolagem
export function rotacao(guinada: number, arfagem: number, rolagem: number): Matriz {
    const cy = Math.cos(guinada);
    const sy = Math.sin(guinada);
    const cx = Math.cos(arfagem);
    const sx = Math.sin(arfagem);
    const cz = Math.cos(rolagem);
    const sz = Math.sin(rolagem);
    return [
        cy * cz + sy * sx * sz,
        cx * sz,
        -sy * cz + cy * sx * sz,
        -cy * sz + sy * sx * cz,
        cx * cz,
        sy * sz + cy * sx * cz,
        sy * cx,
        -sx,
        cy * cx,
    ];
}

// O produto a × b, por coluna, como o WebGL lê
export function multiplicar(a: Matriz, b: Matriz): Matriz {
    const [a0, a1, a2, a3, a4, a5, a6, a7, a8] = a;
    const coluna = (x: number, y: number, z: number) => [
        a0 * x + a3 * y + a6 * z,
        a1 * x + a4 * y + a7 * z,
        a2 * x + a5 * y + a8 * z,
    ];
    return [...coluna(b[0], b[1], b[2]), ...coluna(b[3], b[4], b[5]), ...coluna(b[6], b[7], b[8])] as Matriz;
}

function compilar(gl: WebGL2RenderingContext, tipo: number, fonte: string) {
    const shader = gl.createShader(tipo);
    if (!shader) return null;
    gl.shaderSource(shader, fonte);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    gl.deleteShader(shader);
    return null;
}

function ligar(gl: WebGL2RenderingContext) {
    const vertices = compilar(gl, gl.VERTEX_SHADER, VERTICES);
    const fragmentos = compilar(gl, gl.FRAGMENT_SHADER, FRAGMENTOS);
    const programa = gl.createProgram();
    if (!vertices || !fragmentos || !programa) return null;
    gl.attachShader(programa, vertices);
    gl.attachShader(programa, fragmentos);
    gl.linkProgram(programa);
    gl.deleteShader(vertices);
    gl.deleteShader(fragmentos);
    if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) return null;
    return programa;
}

// Monta o Prism no canvas e devolve a função que desmonta. Sem WebGL2 (ou se o shader não compilar), devolve null, e a
// tela fica com o fundo liso. Com o "reduzir movimento", um quadro parado, sem a entrada, sem o giro e sem o cursor
export function montarPrism(canvas: HTMLCanvasElement): (() => void) | null {
    const gl = canvas.getContext("webgl2", {
        alpha: true,
        premultipliedAlpha: true,
        antialias: false,
        depth: false,
        stencil: false,
    });
    if (!gl) return null;
    const programa = ligar(gl);
    if (!programa) return null;
    const u = (nome: string) => gl.getUniformLocation(programa, nome);
    const vao = gl.createVertexArray();
    const parado = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const metade = AJUSTES.base * 0.5;
    const pose = { guinada: 0, arfagem: 0 };
    const cursor = { x: 0, y: 0, dentro: false };
    let tempo = 0;
    let entrada = parado ? 1 : 0;
    let quadro = 0;
    let ultimo = 0;
    let visivel = true;

    // Função de seta, não declaração: assim o TypeScript mantém o gl conferido acima
    const desenhar = () => {
        const t = tempo * AJUSTES.velocidade;
        const giro = rotacao(t * 0.55, Math.sin(t * 0.6 + 0.6) * 0.6, Math.sin(t * 0.35 + 1.9) * 0.5);
        const acende = entrada * entrada * (3 - 2 * entrada);
        gl.bindVertexArray(vao);
        gl.viewport(0, 0, canvas.width, canvas.height);
        // Pelo protótipo: o Biome lê o gl.useProgram como um hook do React (o nome começa com use) chamado fora de ordem
        WebGL2RenderingContext.prototype.useProgram.call(gl, programa);
        gl.uniform2f(u("uResolution"), canvas.width, canvas.height);
        gl.uniformMatrix3fv(u("uRay"), false, multiplicar(rotacao(pose.guinada, pose.arfagem, 0), giro));
        gl.uniform1f(u("uGlow"), AJUSTES.brilho * acende * acende);
        gl.uniform1f(u("uColorFreq"), AJUSTES.frequenciaDaCor);
        gl.uniform1f(u("uCenterShift"), AJUSTES.altura * 0.25);
        gl.uniform1f(u("uInvBaseHalf"), 1 / metade);
        gl.uniform1f(u("uInvHeight"), 1 / AJUSTES.altura);
        gl.uniform1f(u("uMinAxis"), Math.min(metade, AJUSTES.altura));
        gl.uniform1f(u("uPxScale"), 1 / (canvas.height * 0.1 * AJUSTES.escala));
        gl.uniform1f(u("uSaturation"), AJUSTES.saturacao);
        // A luz como tinta no claro; no escuro, a luz mesmo. Lido a cada quadro: o tema pode mudar com a tela aberta
        gl.uniform1f(u("uLight"), document.documentElement.classList.contains("dark") ? 0 : 1);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    function redimensionar() {
        const escala = Math.min(window.devicePixelRatio || 1, 2) * AJUSTES.resolucao;
        canvas.width = Math.max(1, Math.round(canvas.clientWidth * escala));
        canvas.height = Math.max(1, Math.round(canvas.clientHeight * escala));
        desenhar();
        acordar();
    }

    function passo(agora: number) {
        quadro = 0;
        if (!visivel || document.hidden) return;
        const dt = ultimo ? Math.min(0.05, Math.max(0.001, (agora - ultimo) / 1000)) : 1 / 60;
        ultimo = agora;
        tempo += dt;
        entrada = Math.min(1, entrada + dt / SEGUNDOS_DA_ENTRADA);
        const alcance = 0.09 * AJUSTES.forcaDoCursor;
        const segue = 1 - (1 - AJUSTES.inercia) ** (dt * 60);
        pose.guinada += ((cursor.dentro ? -cursor.x * alcance : 0) - pose.guinada) * segue;
        pose.arfagem += ((cursor.dentro ? cursor.y * alcance : 0) - pose.arfagem) * segue;
        desenhar();
        quadro = requestAnimationFrame(passo);
    }

    function acordar() {
        if (!parado && !quadro && visivel && !document.hidden) quadro = requestAnimationFrame(passo);
    }

    function aoMover(evento: PointerEvent) {
        const caixa = canvas.getBoundingClientRect();
        const x = ((evento.clientX - caixa.left) / Math.max(1, caixa.width)) * 2 - 1;
        const y = ((evento.clientY - caixa.top) / Math.max(1, caixa.height)) * 2 - 1;
        cursor.dentro = Math.abs(x) <= 1 && Math.abs(y) <= 1;
        cursor.x = Math.max(-1, Math.min(1, x));
        cursor.y = Math.max(-1, Math.min(1, y));
    }
    function aoSair() {
        cursor.dentro = false;
    }
    function aoMudarAVisibilidade() {
        ultimo = 0;
        acordar();
    }

    const tamanho = new ResizeObserver(redimensionar);
    tamanho.observe(canvas);
    const vista = new IntersectionObserver((entradas) => {
        visivel = entradas.some((e) => e.isIntersecting);
        ultimo = 0;
        acordar();
    });
    vista.observe(canvas);
    window.addEventListener("pointermove", aoMover, { passive: true });
    window.addEventListener("blur", aoSair);
    document.documentElement.addEventListener("pointerleave", aoSair);
    document.addEventListener("visibilitychange", aoMudarAVisibilidade);
    redimensionar();

    return () => {
        cancelAnimationFrame(quadro);
        tamanho.disconnect();
        vista.disconnect();
        window.removeEventListener("pointermove", aoMover);
        window.removeEventListener("blur", aoSair);
        document.documentElement.removeEventListener("pointerleave", aoSair);
        document.removeEventListener("visibilitychange", aoMudarAVisibilidade);
        gl.deleteProgram(programa);
        gl.deleteVertexArray(vao);
    };
}
