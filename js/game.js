"use strict";

// My recommendation is to recommend standard SI units for all quantities:

// 1 Meter for distances.
// 1 Meter/Second for velocities.
// 1 Meter/Second^2 for accelerations.
// 1 Kilogram for mass.
// 1 Lumen for light intensity when using physically based lights.

// Constants
//const floorMaterial = new THREE.MeshBasicMaterial( { map: new THREE.TextureLoader().load('assets/grass.jpg') } );
const floorMaterial = new THREE.MeshBasicMaterial( { map: new THREE.TextureLoader().load('assets/tiles.jpg') } );
const frames = 60;
const zombieVelocity = 2;
const runnerVelocity = 6;
const zombieCollisionRadius = 1.8;
const zombieCollisionRadiusSq = zombieCollisionRadius * zombieCollisionRadius;
const zombieSpawnStep = 2.4;

const clock = new THREE.Clock();

//Globals
var scene;
var footprint;
var renderer;
var camera;
var obstacles = [];
var zombies = [];
var dX = 0;
var dZ = 0;
var angle = Math.PI * 1.50001; // 270 degrees makes a strange dZ;
var velocity = 0;

var mixers = [];

var audioGame;
var audioDownShort;
var audioGameOver;
var audioIntro;

var personCommand = '';
var gameCommand = '';
var keyState = {
  left: false,
  right: false,
  run: false,
  stop: false
};
var lastHudUpdate = 0;
var restartButtonTimer = null;


var lastDate = new Date();
var lastSec = 0;
var frameRate;

function radians_to_degrees(radians)
{
  return radians * (180/Math.PI);
};

var createScene = function () {
  scene = new THREE.Scene();
  scene.background = new THREE.Color( 0x87CEEB );
  scene.fog = new THREE.Fog( 0xa0a0a0, 50, 100 );

  camera = new THREE.PerspectiveCamera( 75, window.innerWidth/window.innerHeight, 0.1, 1000 );
  camera.position.y = 2.75;

  renderer = new THREE.WebGLRenderer();
  renderer.setSize( window.innerWidth, window.innerHeight );

  document.getElementById('canvas').appendChild( renderer.domElement );

  // Add lights
  var light = new THREE.HemisphereLight( 0xffffff, 0x444444 );
  light.position.set( 0, 200, 0 );
  scene.add( light );
  scene.add(new THREE.AmbientLight(0xffffff, 0.45));

  var keyLight = new THREE.DirectionalLight(0xffffff, 0.75);
  keyLight.position.set(20, 30, 10);
  scene.add(keyLight);

  // Ground
  var mesh = new THREE.Mesh( new THREE.PlaneBufferGeometry( 200, 200 ), floorMaterial );
  mesh.rotation.x = - Math.PI / 2;
  mesh.receiveShadow = true;
  scene.add( mesh );
};

var random = function (from, to) {
  var span = to - from;
  var number =  Math.floor((Math.random() * span) + from + 1);
  if (Math.random() < 0.5)
    return number * -1;

  return number;
}

var createBoxes = function (count) {
  var boxes = 0;
  while (boxes < count) {
    var randomX = random(0,97);
    var randomZ = random(0,97);

    if (!checkCollision(randomX,randomZ) && distance(0,0,randomX, randomZ) > 10) {
      ModelHelper.createBox(randomX,randomZ);
      boxes++;
    }
  }
}

var createWorld = function () {

  createBoxes(200);

  ModelHelper.createBounds();
  footprint = ModelHelper.createFootprint();

  ModelHelper.createSpawn();

};

var distance = function (x1, z1, x2, z2) {
  var deltaX = x1 - x2;
  var deltaZ = z1 - z2;

  return Math.sqrt(deltaX*deltaX + deltaZ*deltaZ);
};

function checkCollision(x,z) {
  if (x < -97 || x > 97 || z < -97 || z > 97) {
    return true;
  }

  for (var i = 0; i < obstacles.length; i++) {
    if (distance(x, z, obstacles[i].position.x, obstacles[i].position.z) < 2.8) {
      return true;
    }
  }

  return false;
};

function checkZombieOverlap(x, z, zombieIndex, movedPositions) {
  for (var i = 0; i < zombies.length; i++) {
    if (i === zombieIndex) {
      continue;
    }

    var otherPos = movedPositions && movedPositions[i] ? movedPositions[i] : zombies[i].position;
    var dx = x - otherPos.x;
    var dz = z - otherPos.z;
    var distSq = dx * dx + dz * dz;

    if (distSq < zombieCollisionRadiusSq) {
      return true;
    }
  }

  return false;
}

function getZombieSpawnPosition() {
  var spawnX = 0;
  var spawnZ = -10;

  for (var i = 0; i < 40; i++) {
    if (!checkCollision(spawnX, spawnZ) && !checkZombieOverlap(spawnX, spawnZ, -1, null)) {
      return { x: spawnX, z: spawnZ };
    }

    // Queue zombies behind the spawn marker when front positions are occupied.
    spawnZ -= zombieSpawnStep;
  }

  return { x: 0, z: -10 };
}

function canZombieMoveTo(x, z, zombieIndex, movedPositions) {
  return !checkCollision(x, z) && !checkZombieOverlap(x, z, zombieIndex, movedPositions);
}

var animate = function () {
  requestAnimationFrame( animate );

  if (gameCommand === 'gameover') {
    if (audioGame.volume >= 0.02) {
      audioGame.volume = audioGame.volume - 0.02;
    }

    if (audioGame.volume <= 0.02) {
      audioGame.pause()
      audioGame.src = 'data:audioGame/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAVFYAAFRWAAABAAgAZGF0YQAAAAA=';
      audioGameOver.play();
    }
  }

  if (gameCommand === 'run') {
    if (keyState.left) {
      moveLeft(0.05);
    }
    if (keyState.right) {
      moveRight(0.05);
    }

    if (keyState.run) {
      personCommand = 'run';
    } else if (keyState.stop) {
      personCommand = 'stop';
    }

    //Animate zomies
    // const delta = clock.getDelta();
    // for ( const mixer of mixers ) {
    //   mixer.update( delta );
    // }

    var nextdX = (Math.cos(angle) * velocity) / frames;
    var nextdZ = (Math.sin(angle) * velocity) / frames;

    var collision = checkCollision(footprint.position.x + nextdX, footprint.position.z - nextdZ);

    if (!collision) {
      dX = nextdX;
      dZ = nextdZ;

      scene.position.x -= dX;
      footprint.position.x += dX;

      scene.position.z += dZ;
      footprint.position.z -= dZ;
    }

    var movedZombiePositions = [];
    for (var zombieIndex = 0; zombieIndex < zombies.length; zombieIndex++) {
      var item = zombies[zombieIndex];
      var zombieX = footprint.position.x - item.position.x;
      var zombieZ = footprint.position.z - item.position.z;
      var zAngle = Math.atan2(zombieX, zombieZ) - Math.PI * 0.5;
      var step = zombieVelocity / frames;

      item.rotation.y = zAngle + Math.PI * 0.5;
      var zombieNextX = item.position.x + (Math.cos(zAngle) * step);
      var zombieNextZ = item.position.z - (Math.sin(zAngle) * step);

      if (canZombieMoveTo(zombieNextX, zombieNextZ, zombieIndex, movedZombiePositions)) {
        item.position.x = zombieNextX;
        item.position.z = zombieNextZ;
      } else {
        // If a crate blocks the direct path, try to flow around it.
        var detourAngles = [0.45, -0.45, 0.9, -0.9, 1.35, -1.35];
        for (var detourIndex = 0; detourIndex < detourAngles.length; detourIndex++) {
          var steerAngle = zAngle + detourAngles[detourIndex];
          var detourX = item.position.x + (Math.cos(steerAngle) * step);
          var detourZ = item.position.z - (Math.sin(steerAngle) * step);

          if (canZombieMoveTo(detourX, detourZ, zombieIndex, movedZombiePositions)) {
            item.position.x = detourX;
            item.position.z = detourZ;
            break;
          }
        }
      }

      movedZombiePositions[zombieIndex] = { x: item.position.x, z: item.position.z };

      if (Math.sqrt(zombieX*zombieX + zombieZ*zombieZ) < 2.8) {
        if (gameCommand !== 'gameover') {
          gameCommand = 'gameover';
          var gameover = document.getElementById('game__gameover');
          var restartButton = document.getElementById('game__restart');
          gameover.style.display = 'block';
          gameover.classList.add('gameover');

          document.getElementsByClassName('game__title')[0].classList.add('gameover');
          document.getElementById('game__counter').classList.add('gameover');

          if (restartButtonTimer) {
            clearTimeout(restartButtonTimer);
          }

          restartButtonTimer = setTimeout(function () {
            restartButton.style.display = 'block';
          }, 6000);
        }
      }

      //zombies collide with obsicals or each other?
    }

    if (personCommand === 'run') {
      if (velocity < runnerVelocity) {
        velocity += 0.5;
      }
    }

    if (personCommand === 'stop') {
      if (velocity > 0) {
        velocity -= 0.5;
      }
    }
    compass.style.transform = 'rotate(' + Math.floor(radians_to_degrees(angle + Math.PI * 0.5)) + 'deg)';
  }

  var now = new Date;
  var mills = now - lastDate;

  if (lastSec !== now.getSeconds()) {
    lastSec = now.getSeconds();
    frameRate = Math.floor(1000/mills);
  }
  lastDate = Date.now();

  if (Date.now() - lastHudUpdate > 250) {
    info.innerHTML = 'Framerate: ' + frameRate + ' - Angle: ' +  Math.floor(radians_to_degrees(angle));
    info.innerHTML += '<br/>Zombies: ' + zombies.length;
    lastHudUpdate = Date.now();
  }

  renderer.render( scene, camera );
};

var moveLeft = function (step) {
  if (gameCommand === 'run') {
    angle -= step ;
    if (angle < 0) {
      angle += Math.PI * 2;
    }
    camera.rotation.y -= step;
  }
};


var moveRight = function (step) {
  if (gameCommand === 'run') {
    angle += step;
    if (angle >= Math.PI * 2) {
      angle -= Math.PI * 2;
    }
    camera.rotation.y += step;
  }
};

function keyPressed(e) {
  switch(e.key) {
    case 'ArrowLeft':
    case 'a':
    case 'A':
      e.preventDefault();
      keyState.left = true;
      break;
    case 'ArrowRight':
    case 'd':
    case 'D':
      e.preventDefault();
      keyState.right = true;
      break;
    case 'ArrowDown':
    case 's':
    case 'S':
      e.preventDefault();
      keyState.run = true;
      keyState.stop = false;
      break;
    case 'ArrowUp':
    case 'w':
    case 'W':
      e.preventDefault();
      keyState.stop = true;
      keyState.run = false;
      break;
    }
}

document.body.addEventListener('keydown', keyPressed, false);

function keyReleased(e) {
  switch(e.key) {
    case 'ArrowLeft':
    case 'a':
    case 'A':
      keyState.left = false;
      break;
    case 'ArrowRight':
    case 'd':
    case 'D':
      keyState.right = false;
      break;
    case 'ArrowDown':
    case 's':
    case 'S':
      keyState.run = false;
      break;
    case 'ArrowUp':
    case 'w':
    case 'W':
      keyState.stop = false;
      break;
  }
}

document.body.addEventListener('keyup', keyReleased, false);



function swipedetect(el, callback){
  var startX;

  el.addEventListener('touchstart', function(e){
    startX = e.touches[0].pageX
    e.preventDefault()
  }, false)


  el.addEventListener('touchmove', function(e){
      e.preventDefault() 

      var currentX = e.touches[0].clientX;
    
      if (startX) {
        if (startX - currentX > - 75) {
          var factor = (startX - currentX) / 10000;
          moveLeft(factor);
        }
        
        if (startX - currentX < 75) {
          var factor = (currentX - startX) / 10000;
          moveRight(factor);
        }
      }
  }, false)

}    


var el = document.getElementById('game__touchpad');
swipedetect(el, function(swipedir){
    
  
  //Output swipedir
});

function pad(num, size) {
  var s = num+"";
  while (s.length < size) s = "0" + s;
  return s;
}

document.addEventListener('click', function (event) {
  if (event.target.matches('#game__restart')) {
    event.preventDefault();
    window.location.reload();
    return;
  }

  if (event.target.matches('#intro__start')) {
    event.preventDefault();
    gameCommand = 'ready-run';
    document.getElementById('intro').style.display = 'none';

    audioIntro.pause()
    audioIntro.src = 'data:audioGame/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAVFYAAFRWAAABAAgAZGF0YQAAAAA=';
    audioDownShort.play();

    //var countdown = document.getElementById('game__start');
    var counter = document.getElementById('game__counter');
    //var zombieCounter = document.getElementById('game__zombies');

    var min = 0;
    var sec = -3;

    var countdownX = document.getElementById('game__start' + ((sec) * -1));
    countdownX.classList.add('game__countdown--zoom');

    var inv = setInterval(function () {
      if (sec <= 0) {
        sec += 1;

        var countdownX = document.getElementById('game__start' + ((sec) * -1));
        if (countdownX) {
          countdownX.classList.add('game__countdown--zoom');
        }
      }

      if (sec ==  0 && min == 0) {
        gameCommand = 'run';
        personCommand = 'run';

        audioGame.play();

      }

      if (gameCommand === 'run') {
        if (sec % 15 == 0) {
          //zombieCounter.innerHTML = zombies.length + 1;
          var spawnPos = getZombieSpawnPosition();
          ModelHelper.createZombie(spawnPos.x, spawnPos.z);

          createBoxes(10);
        }

        counter.innerHTML = pad(min,2) + ':' + pad(sec,2);

        if (gameCommand === 'gameover') {
          clearInterval(inv);
        }

        sec += 1;
         if (sec === 60) {
           min += 1;
           sec = 0;
         }

         counter.innerHTML = pad(min,2) + ':' + pad(sec,2);
      }

      }, 1000);


  }


}, false);

  function is_touch_device() {
    var prefixes = ' -webkit- -moz- -o- -ms- '.split(' ');
    var mq = function(query) {
        return window.matchMedia(query).matches;
    }

    if (('ontouchstart' in window) || window.DocumentTouch && document instanceof DocumentTouch) {
        return true;
    }

    // include the 'heartz' as a way to have a non matching MQ to help terminate the join
    // https://git.io/vznFH
    var query = ['(', prefixes.join('touch-enabled),('), 'heartz', ')'].join('');
    return mq(query);
  }

document.addEventListener('DOMContentLoaded', function(){
  if (is_touch_device()) {
      document.getElementsByTagName('body')[0].classList.add('isTouch');
  } 


  audioGame = new Audio('assets/gameloop.mp3');
  audioGame.loop = true;
  audioGame.load();

  audioDownShort = new Audio('assets/down-short.mp3');
  audioDownShort.load();

  audioGameOver = new Audio('assets/gameover.mp3');
  audioGameOver.loop = true;
  audioGameOver.load();

  audioIntro = new Audio('assets/gameover.mp3');
  audioIntro.loop = true;
  audioIntro.play();

  //Prepare game scene
  createScene();
  createWorld();

  animate();
}, false);
