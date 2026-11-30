#version 300 es
precision highp float;

in vec2 oUV;
out vec4 fragColor;

uniform float uFogStart;
uniform float uFogEnd;
uniform vec3  uFogColor;

float calcFogAmount(float start, float end, float dist)
{
	return clamp((dist - start) / (end - start), 0.0, 1.0);
}

void main() {
	vec3 gold = vec3(1.0, 0.78, 0.2);
	float alpha = pow(1.0 - oUV.y, 2.0);

	float eyeDepth = 1.0 / gl_FragCoord.w;
	float fogAmount = calcFogAmount(uFogStart, uFogEnd, eyeDepth);

	vec3 color = mix(gold, uFogColor, fogAmount);
	alpha *= 1.0 - fogAmount;
	fragColor = vec4(color, alpha);
}
