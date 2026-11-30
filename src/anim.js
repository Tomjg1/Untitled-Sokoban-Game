// from https://easings.net
function easeInOutQuad(x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
function easeInExpo(x)    { return x === 0 ? 0 : Math.pow(2, 10 * x - 10); }
function easeOutCubic(x)  { return 1 - Math.pow(1 - x, 3); }
function easeInCubic(x)   { return x * x * x; }
function easeOutQuad(x)   { return 1 - (1 - x) * (1 - x); }

function moveTowards(current, target, maxDelta) {
  if (Math.abs(target - current) <= maxDelta) return target;
  return current + Math.sign(target - current) * maxDelta;
}

const lerp = (a, b, t) => a * (1 - t) + b * t;

function boxWaterDrop(a, b, t) {
	tx = easeInOutQuad(t);
	ty = easeInExpo(t);
	tz = easeInOutQuad(t);

	return vec3.fromValues(lerp(a[0], b[0], tx), lerp(a[1], b[1], ty), lerp(a[2], b[2], tz));
}

function playerMoveAnimation(a, b, t) {
	t = easeInOutQuad(t);
	let p = vec3.create();
	vec3.lerp(p, a, b, t);
	return p
}

class Animator {
  constructor() {
	  this.finished = true;
	  this.objects = new Map();
  }

  key(pos, type) { return `${pos.x},${pos.z},${type}`; }

  addObject(pos, sceneRef, type) {
    const k = this.key(pos, type);
    if (this.objects.has(k)) {
      throw new Error(`Already have a "${type}" at ${pos.x},${pos.z}`);
    }
	this.objects.set(k, {
		canonicalPos: { x: pos.x, z: pos.z },
		sceneRef: sceneRef,
		type: type,
		startPos: vec3.fromValues(pos.x, 0, pos.z),
		targetPos: vec3.fromValues(pos.x, 0, pos.z),
		offset: vec3.fromValues(0.5, 0, 0.5),
		animTime: 0.0,
		animTotalTime: 0.3,
		animation: playerMoveAnimation
	});
	sceneRef.model.position = vec3.fromValues(pos.x + 0.5, 0, pos.z + 0.5);
    return sceneRef;
  }

	clearObjects(state) {
		for (const {sceneRef} of this.objects.values()) {
			removeObjectByRef(state, sceneRef);
		}
		this.objects.clear();
		this.finished = true;
	}

	getMoveAnimationData(type, inWater) {
	  if (type === "box" && inWater) {
		return { animation: boxWaterDrop, duration: 0.33 };
	  }
	  return { animation: playerMoveAnimation, duration: 0.2 };
	}

	performMoves(moves) {
		if (!this.finished) return false;

		// All moving objects
		const moving = new Map();

		for (const move of moves) {
			const obj = this.objects.get(this.key(move.from, move.type));
			if (obj) moving.set(obj, move);
			else console.warn(`No "${move.type}" at ${move.from.x},${move.from.z} to move`);
		}
		if (moving.size === 0) return false;

		// Where the objects will be after animations finish
		const next = new Map();
		for (const obj of this.objects.values()) {
			const move = moving.get(obj);
			const dest = move ? move.to : obj.canonicalPos;
			const k = this.key(dest, obj.type);
			if (next.has(k)) {
				console.warn(`Move rejected, "${obj.type}" collision at ${dest.x},${dest.z}`);
      			return false;
			}
			next.set(k, obj);
		}

		for (const [obj, { to, instant, inWater }] of moving) {
			vec3.set(obj.startPos, obj.canonicalPos.x, 0, obj.canonicalPos.z);
			vec3.set(obj.targetPos, to.x, 0, to.z);
			obj.canonicalPos = { x: to.x, z: to.z };
			obj.animData = this.getMoveAnimationData(obj.type, inWater)
			obj.animTime = instant ? 0.001 : obj.animData.duration;
			obj.targetPos[1] = inWater ? -0.8 : 0
		}

		this.objects = next;
		this.finished = false;
		return true;
	}

	update(deltaTime) {
	  let animsInProgress = false;
		for (const obj of this.objects.values()) {

			if (obj.animTime <= 0) continue;

			obj.animTime = Math.max(obj.animTime - deltaTime, 0);

			// animTime counts down, so progress is how much of the total has elapsed
			let t = 1 - obj.animTime / obj.animData.duration;

			obj.sceneRef.model.position = obj.animData.animation(obj.startPos, obj.targetPos, t)
			vec3.add(obj.sceneRef.model.position, obj.sceneRef.model.position, obj.offset);

			if (obj.animTime > 0) {
			  animsInProgress = true;
			} else {
			  //vec3.copy(obj.startPos, obj.targetPos);
			  obj.animTime = 0
			}
		}

	  this.finished = !animsInProgress;

	}
}
