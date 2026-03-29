function ModelHelper() {

  const boundsMaterial = new THREE.MeshBasicMaterial( { color: 0x0f0f0f } );
  const footprintMaterial = new THREE.MeshBasicMaterial( { color: 0x000000, opacity: 0.3, transparent: true, depthWrite: false } );
  const spawnMaterial = new THREE.MeshBasicMaterial( { color: 0xaf111c, opacity: 0.85, transparent: true, depthWrite: false } );
  
  const box1Material = new THREE.MeshBasicMaterial( { map: new THREE.TextureLoader().load('assets/box_1.jpg') } );
  const box2Material = new THREE.MeshBasicMaterial( { map: new THREE.TextureLoader().load('assets/box_2.png') } );
  const box3Material = new THREE.MeshBasicMaterial( { map: new THREE.TextureLoader().load('assets/box_3.jpg') } );
  const box4Material = new THREE.MeshBasicMaterial( { map: new THREE.TextureLoader().load('assets/box_4.png') } );
  const box5Material = new THREE.MeshBasicMaterial( { map: new THREE.TextureLoader().load('assets/box_5.jpg') } );
  const box6Material = new THREE.MeshBasicMaterial( { map: new THREE.TextureLoader().load('assets/box_6.png') } );

  const brickMaterial = new THREE.MeshBasicMaterial( { map: new THREE.TextureLoader().load('assets/bricks-light.jpg') } );
  const zombieModelPath = 'assets/zombie.glb';
  var zombieTemplate = null;
  var zombieLoading = false;
  var pendingZombieSpawns = [];

  //copied code
  var random = function (from, to) {
    var span = to - from;
    var number =  Math.floor((Math.random() * span) + from + 1);
    if (Math.random() < 0.5)
      return number * -1;
  
    return number;
  }

  this.createBox = function (x,y) {
    var geometry = new THREE.CubeGeometry(2,2,2);

    var material;

    switch(random(1,6)) {
      case 1:
        material = box1Material; 
        break;
      case 2:
        material = box2Material;
        break;
      case 3:
        material = box3Material;
        break;
      case 4:
        material = box4Material;
        break;
      case 5:
        material = box5Material;
        break;
      default:
        material = box6Material;
    }

    var obj = new THREE.Mesh(geometry, material);
    obj.position.set(x,1,y);

    scene.add(obj);
    obstacles.push(obj);

    return obj;
  }

  this.createZombie = function (x,y) {
    var createFallbackZombie = function (spawnX, spawnY) {
      var geometry = new THREE.CylinderGeometry(0.7, 0.8, 2.2, 8);
      var material = new THREE.MeshBasicMaterial({ color: 0x4d8b40 });
      var fallback = new THREE.Mesh(geometry, material);
      fallback.position.set(spawnX, 1.1, spawnY);
      scene.add(fallback);
      zombies.push(fallback);
    };

    var createZombieInstance = function (sourceModel, spawnX, spawnY) {
      var model = sourceModel.clone(true);

      var initialBox = new THREE.Box3().setFromObject(model);
      var initialSize = new THREE.Vector3();
      initialBox.getSize(initialSize);

      // Keep different GLB assets at a predictable gameplay size.
      if (initialSize.y > 0) {
        var scaleFactor = 2.2 / initialSize.y;
        model.scale.setScalar(scaleFactor);
      }

      model.traverse(function (child) {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;

          if (child.material && child.material.isMeshStandardMaterial) {
            child.material.metalness = 0.05;
            child.material.roughness = 0.9;
          }
        }
      });

      var finalBox = new THREE.Box3().setFromObject(model);
      model.position.set(spawnX, 0, spawnY);
      model.position.y = -finalBox.min.y + 0.05;

      scene.add(model);
      zombies.push(model);
      return model;
    };

    var flushPendingZombies = function () {
      pendingZombieSpawns.forEach(function (spawn) {
        createZombieInstance(zombieTemplate, spawn.x, spawn.y);
      });
      pendingZombieSpawns = [];
    };

    if (zombieTemplate) {
      return createZombieInstance(zombieTemplate, x, y);
    }

    pendingZombieSpawns.push({ x: x, y: y });

    if (zombieLoading) {
      return null;
    }

    zombieLoading = true;

    var loader = new THREE.GLTFLoader();
    loader.load(zombieModelPath, function (obj) {
      zombieTemplate = obj.scene;
      zombieLoading = false;
      flushPendingZombies();
    }, undefined, function () {
      console.error('Could not load zombie model:', zombieModelPath);
      pendingZombieSpawns.forEach(function (spawn) {
        createFallbackZombie(spawn.x, spawn.y);
      });
      zombieLoading = false;
      pendingZombieSpawns = [];
    });

    return null;
  }

  this.createFootprint = function () {
    var geometry = new THREE.CylinderGeometry( 2.2, 2.2, 0.1, 32 );
    var obj = new THREE.Mesh( geometry, footprintMaterial );
    obj.name = 'footprint';
    scene.add( obj );

    return obj;
  }

  this.createSpawn = function () {
    var geometry = new THREE.CylinderGeometry( 2, 2, 0.1, 32 );
    var obj = new THREE.Mesh( geometry, spawnMaterial );
    obj.name = 'spawn';
    obj.position.x = 0;
    obj.position.z = -10;
    scene.add( obj );

    return obj;
  }

  var createBrickWall = function(x,z, wide) {
    var geometry;
    
    if (wide) {
      geometry = new THREE.CubeGeometry(5,5,0.1);
    } else {
      geometry = new THREE.CubeGeometry(0.1,5,5);
    }
    
    var obj = new THREE.Mesh( geometry, brickMaterial );
    
    if (wide) {
      obj.position.set(x+2.5,2.5,z);
    } else {
      obj.position.set(x,2.5,z+2.5);
    }
    
    scene.add(obj);
  }

  this.createBounds = function () {
    for (var i = -20; i < 20; i++) {
      //south bounds
      createBrickWall(i * 5, 100, true)

      //west
      createBrickWall(-100, i * 5, false)

      //east
      createBrickWall(100, i * 5, false)

      //north
      createBrickWall(i * 5, -100, true)
    }
  };


}
var ModelHelper = new ModelHelper();
