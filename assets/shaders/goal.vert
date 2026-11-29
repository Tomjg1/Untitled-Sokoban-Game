#version 300 es
in vec3 aPosition;
in vec2 aUV;

out vec2 oUV;

uniform mat4 uProjectionMatrix;
uniform mat4 uViewMatrix;
uniform mat4 uModelMatrix;

void main() {
	gl_Position = uProjectionMatrix * uViewMatrix * uModelMatrix * vec4(aPosition, 1.0);
	oUV = aUV;
}
