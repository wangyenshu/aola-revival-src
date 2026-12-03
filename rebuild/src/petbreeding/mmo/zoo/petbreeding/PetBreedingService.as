package mmo.zoo.petbreeding
{
   import flash.events.EventDispatcher;
   import flash.geom.Point;
   import mmo.framework.comm.SocketClient;
   import mmo.framework.comm.SocketClientEvent;
   import mmo.houseinterfaces.IHouseService;
   import mmo.houseinterfaces.IPetBreedingService;
   import mmo.houseinterfaces.ZooInfo;
   import mmo.houseinterfaces.decorate.IHouseDecorator;
   import mmo.houseinterfaces.material.MaterialSketch;
   import mmo.houseinterfaces.material.MaterialView;
   import mmo.houseinterfaces.material.UserMaterialWrap;
   import mmo.interfaces.changeable.IChangeableObject;
   import mmo.interfaces.zoo.event.ZooEvent;
   import mmo.interfaces.zoo.event.ZooEventDispatcher;

   /**
    * REBUILT zoo/petbreedingservice ("PetBreedingService", lost): the 动物园's 2013 decorator and
    * IPetBreedingService. The 动物园 itself is rebuilt as its furniture (b020000, ZooRevived), so the
    * decorator does nothing; what the quests ask of the service is answered from the ZooExtension
    * replies (server zoo.ts): the animals of one's own zoo (petsOfTheZoo, 97_4 getAnimalInfos), its
    * info (zooInfo: 97_1, fedCount the grown animals of the 动物仓库, 97_10), and ZooEvent.
    * ZOO_PUT_ANIMAL when one is put into it (97_5): 加入动物协会's 动物园 step (taskext/task1909,
    * Task1912Initialler) waits for it.
    */
   public class PetBreedingService extends EventDispatcher implements IHouseDecorator, IPetBreedingService
   {
      private static const EXT:String = "ZooExtension";
      private var pets:Array = [];
      private var info:ZooInfo = new ZooInfo();
      private var grown:int;

      public function PetBreedingService()
      {
         super();
         var sc:SocketClient = SocketClient.instance;
         sc.addEventListener("97_4", onAnimals);
         sc.addEventListener("97_1", onInfo);
         sc.addEventListener("97_10", onGrown);
         sc.addEventListener("97_5", onPut);
         sc.sendXtMessage(EXT, "97_1", {un: sc.myUserName});
         sc.sendXtMessage(EXT, "97_4", {un: sc.myUserName});
         sc.sendXtMessage(EXT, "97_10", {});
      }

      private static function mine(p:Object):Boolean
      {
         return p.un == null || String(p.un) == SocketClient.instance.myUserName;
      }

      private function onAnimals(e:SocketClientEvent):void
      {
         if (!mine(e.params)) return;
         pets = (e.params.animals as Array || []).concat();
      }

      private function onInfo(e:SocketClientEvent):void
      {
         if (!mine(e.params)) return;
         parse(e.params);
      }

      private function onGrown(e:SocketClientEvent):void
      {
         grown = 0;
         for each (var m:Object in e.params.matrues as Array || []) grown += int(m.num);
         parse(null);
      }

      private function parse(p:Object):void
      {
         var was:ZooInfo = info;
         info = new ZooInfo();
         info.pares({level: p ? int(p.lv) : was.level, exp: p ? int(p.exp) : was.exp, fodder: p ? int(p.fodder) : was.fodder,
            userName: SocketClient.instance.myUserName, fedCount: grown, lvlUpNeedExp: p ? int(p.next) : was.lvlUpNeedExp,
            nickName: SocketClient.instance.myUserName, evoCount: 0, expensionTimes: 0, backGround: 0});
         info.count = p ? int(p.n) : was.count;
      }

      private function onPut(e:SocketClientEvent):void
      {
         if (int(e.params.res) != 1) return;
         if (e.params.animal != null) pets.push(e.params.animal);
         info.count = pets.length;
         ZooEventDispatcher.instance.dispatchEvent(new ZooEvent(ZooEvent.ZOO_PUT_ANIMAL, {animal: e.params.animal}));
      }

      // IPetBreedingService
      public function petsOfTheZoo():Array { return pets.concat(); }
      public function get zooInfo():ZooInfo { return info; }
      public function initZooData(param1:ZooInfo):void { if (param1 != null) info = param1; }
      public function removePet(param1:int):void {}
      public function validateLevelOfTheZooIsEnough(param1:int):Boolean { return true; }
      public function validatePet(param1:Point):Boolean { return true; }
      public function validatePetNumber():Boolean { return true; }
      public function validatePetArea(param1:Point, param2:int):int { return 0; }
      public function validateIsCanExband():Boolean { return false; }
      public function get isEiting():Boolean { return false; }
      public function addPet(param1:int, param2:Point):void {}

      // IHouseDecorator: the rebuilt 动物园 draws itself.
      public function preDecorate(param1:IHouseService):void {}
      public function resetHouse(param1:int, param2:int):void {}
      public function getSketch(param1:UserMaterialWrap, param2:int, param3:int):MaterialSketch { return null; }
      public function buildView(param1:UserMaterialWrap, param2:Point):MaterialView { return null; }
      public function save():void {}
      public function close():void {}
      public function getStorageItems():Array { return []; }
      public function decorate():void {}
      public function unUse(param1:MaterialView):void {}
      public function addObject(param1:IChangeableObject):void {}
      public function removeObject(param1:IChangeableObject):void {}
      public function getObjects():Array { return []; }
   }
}
