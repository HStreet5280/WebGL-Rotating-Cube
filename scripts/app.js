// Define shader sources directly in JavaScript
const vertexShaderSource = `
attribute vec4 aPosition;
attribute vec4 aColor;
uniform mat4 uModelViewMatrix;
uniform mat4 uProjectionMatrix;
varying vec4 vColor;

void main() {
    vColor = aColor;
    gl_Position = uProjectionMatrix * uModelViewMatrix * aPosition;
}
`;

const fragmentShaderSource = `
precision mediump float;
varying vec4 vColor;

void main() {
    gl_FragColor = vColor;
}
`;

// Initialize WebGL and shaders
function createShader(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);

    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error(`Error compiling shader: ${gl.getShaderInfoLog(shader)}`);
        gl.deleteShader(shader);
        return null;
    }

    return shader;
}

function createProgram(gl, vertexShaderSource, fragmentShaderSource) {
    const vertexShader = createShader(gl, gl.VERTEX_SHADER, vertexShaderSource);
    const fragmentShader = createShader(gl, gl.FRAGMENT_SHADER, fragmentShaderSource);

    if (!vertexShader || !fragmentShader) {
        return null;
    }

    const program = gl.createProgram();
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.error(`Error linking program: ${gl.getProgramInfoLog(program)}`);
        return null;
    }

    return program;
}

// Global variables
let gl;
let program;
let modelViewMatrixLoc;
let projectionMatrixLoc;
let numPositions = 36; // Example value, adjust according to your data

// Set up initial parameters
let radius = 2;
let theta = 0.5;
let phi = 0.5;
let near = -2;
let far = 2;
const at = [0.0, 0.0, 0.0];
const up = [0.0, 1.0, 0.0];
const left = -3;
const right = 3;
const bottom = -3
const ytop = 3;

// Mouse drag variables
let isDragging = false;
let lastX = 0;
let lastY = 0;
let rotationX = 0;
let rotationY = 0;
const rotationSpeed = 0.01;

// Define vertices, colors, and indices for the cube
const vertices = [
    // Front face
    -1.0, -1.0,  1.0,
     1.0, -1.0,  1.0,
     1.0,  1.0,  1.0,
    -1.0,  1.0,  1.0,

    // Back face
    -1.0, -1.0, -1.0,
    -1.0,  1.0, -1.0,
     1.0,  1.0, -1.0,
     1.0, -1.0, -1.0,

    // Top face
    -1.0,  1.0, -1.0,
    -1.0,  1.0,  1.0,
     1.0,  1.0,  1.0,
     1.0,  1.0, -1.0,

    // Bottom face
    -1.0, -1.0, -1.0,
     1.0, -1.0, -1.0,
     1.0, -1.0,  1.0,
    -1.0, -1.0,  1.0,

    // Right face
     1.0, -1.0, -1.0,
     1.0,  1.0, -1.0,
     1.0,  1.0,  1.0,
     1.0, -1.0,  1.0,

    // Left face
    -1.0, -1.0, -1.0,
    -1.0, -1.0,  1.0,
    -1.0,  1.0,  1.0,
    -1.0,  1.0, -1.0
];

const colors = [
    // Front face
	// Soft Red gradient
	0.9, 0.6, 0.6, 1.0, // Top-left
	1.0, 0.8, 0.8, 1.0, // Top-right
	0.7, 0.3, 0.3, 1.0, // Bottom-left
	0.9, 0.5, 0.5, 1.0,  // Bottom-right

    // Back face
	// Soft Green gradient
	0.6, 0.9, 0.6, 1.0, // Top-left
	0.8, 1.0, 0.8, 1.0, // Top-right
	0.3, 0.7, 0.3, 1.0, // Bottom-left
	0.5, 0.9, 0.5, 1.0,  // Bottom-right

    // Top face
	0.6, 0.8, 0.9, 1.0, // Top-left
	0.7, 0.9, 1.0, 1.0, // Top-right
	0.4, 0.6, 0.8, 1.0, // Bottom-left
	0.5, 0.7, 0.9, 1.0,  // Bottom-right

    // Bottom face
	// Soft Yellow gradient
	1.0, 1.0, 0.6, 1.0, // Top-left
	1.0, 1.0, 0.8, 1.0, // Top-right
	0.9, 0.9, 0.5, 1.0, // Bottom-left
	1.0, 1.0, 0.7, 1.0,  // Bottom-right

    // Right face
	// Soft Magenta gradient
	0.9, 0.6, 0.9, 1.0, // Top-left
	1.0, 0.8, 1.0, 1.0, // Top-right
	0.7, 0.3, 0.7, 1.0, // Bottom-left
	0.9, 0.5, 0.9, 1.0,  // Bottom-right

    // Left face
	// Soft Cyan gradient
	0.6, 0.9, 0.9, 1.0, // Top-left
	0.8, 1.0, 1.0, 1.0, // Top-right
	0.3, 0.7, 0.7, 1.0, // Bottom-left
	0.5, 0.9, 0.9, 1.0,  // Bottom-right
];

const indices = [
    0, 1, 2, 0, 2, 3, // Front face
    4, 5, 6, 4, 6, 7, // Back face
    8, 9, 10, 8, 10, 11, // Top face
    12, 13, 14, 12, 14, 15, // Bottom face
    16, 17, 18, 16, 18, 19, // Right face
    20, 21, 22, 20, 22, 23  // Left face
];

// Set up buffers for vertices, colors, and indices
function initBuffers() {
    // Create and bind position buffer
    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);

    const positionAttribLocation = gl.getAttribLocation(program, "aPosition");
    gl.enableVertexAttribArray(positionAttribLocation);
    gl.vertexAttribPointer(positionAttribLocation, 3, gl.FLOAT, false, 0, 0);

    // Create and bind color buffer
    const colorBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(colors), gl.STATIC_DRAW);

    const colorAttribLocation = gl.getAttribLocation(program, "aColor");
    gl.enableVertexAttribArray(colorAttribLocation);
    gl.vertexAttribPointer(colorAttribLocation, 4, gl.FLOAT, false, 0, 0);

    // Create and bind index buffer
    const indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
}

function init() {
    const canvas = document.getElementById("gl-canvas");
    gl = canvas.getContext("webgl2");
    if (!gl) {
        alert("WebGL 2.0 isn't available");
        return;
    }

    // Set the clear color to dark olive green
    gl.clearColor(.5, 1, .83, 1.0); // RGB for dark olive green

    // Create and initialize the shader program
    program = createProgram(gl, vertexShaderSource, fragmentShaderSource);
    if (!program) {
        console.error("Failed to create WebGL program.");
        return;
    }

    gl.useProgram(program);

    // Initialize attribute and uniform locations
    modelViewMatrixLoc = gl.getUniformLocation(program, "uModelViewMatrix");
    projectionMatrixLoc = gl.getUniformLocation(program, "uProjectionMatrix");

    // Initialize buffers
    initBuffers();

    // Enable depth testing
    gl.enable(gl.DEPTH_TEST);

    // Set up mouse event handlers
    canvas.addEventListener("mousedown", (event) => {
        isDragging = true;
        lastX = event.clientX;
        lastY = event.clientY;
    });

    canvas.addEventListener("mouseup", () => {
        isDragging = false;
    });

    canvas.addEventListener("mousemove", (event) => {
        if (isDragging) {
            const deltaX = event.clientX - lastX;
            const deltaY = event.clientY - lastY;
            rotationX += deltaY * rotationSpeed;
            rotationY += deltaX * rotationSpeed;
            lastX = event.clientX;
            lastY = event.clientY;
        }
    });

    // Set up event handlers for the sliders
    document.getElementById("radiusSlider").onchange = function(event) {
        radius = parseFloat(event.target.value);
    };

    document.getElementById("depthSlider").onchange = function(event) {
        far = parseFloat(event.target.value);
        near = -event.target.value / 2;
    };

    render();
}



function render() {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // Calculate eye position
    const eye = [
        radius * Math.sin(theta) * Math.cos(phi),
        radius * Math.sin(theta) * Math.sin(phi),
        radius * Math.cos(theta)
    ];

    // Create model-view matrix
    const modelViewMatrix = glMatrix.mat4.create();

    // Apply translation, rotation, and scaling
    glMatrix.mat4.translate(modelViewMatrix, modelViewMatrix, [0, 0, 0]); // Translate to origin (center of cube)
    const rotationMatrix = glMatrix.mat4.create();
    glMatrix.mat4.rotateX(rotationMatrix, rotationMatrix, rotationX);
    glMatrix.mat4.rotateY(rotationMatrix, rotationMatrix, rotationY);
    glMatrix.mat4.multiply(modelViewMatrix, rotationMatrix, modelViewMatrix);

    // Apply scaling
    glMatrix.mat4.scale(modelViewMatrix, modelViewMatrix, [radius, radius, radius]);

    // Create projection matrix
    const projectionMatrix = glMatrix.mat4.create();
    glMatrix.mat4.ortho(projectionMatrix, left, right, bottom, ytop, near, far);

    // Set uniform matrices
    gl.uniformMatrix4fv(modelViewMatrixLoc, false, new Float32Array(modelViewMatrix));
    gl.uniformMatrix4fv(projectionMatrixLoc, false, new Float32Array(projectionMatrix));

    // Draw the scene
    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
    requestAnimationFrame(render);
}


window.onload = init;
