#version 300 es
precision highp float;

in vec2 oUV;
out vec4 fragColor;
void main() {
	vec3 gold = vec3(1.0, 0.78, 0.2);
	float alpha = pow(1.0 - oUV.y, 2.0);
	fragColor = vec4(gold, alpha);
}
