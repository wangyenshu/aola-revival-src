package mmo.occupation.newOccupation.panel.zoo
{
   import flash.display.MovieClip;
   import flash.display.Sprite;
   import flash.text.TextField;
   import mmo.common.ProgressFullSprite;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.material.zoo.Animal;
   import mmo.interfaces.material.zoo.IZooAnimalDataService;
   import mmo.interfaces.zoo.IZooService;
   import mmo.interfaces.zoo.loader.ZooIconType;
   
   public class LoadIconHelper
   {
      
      private var zooService:IZooService;
      
      private var loadNum:int;
      
      private var index:int;
      
      private var contains:Array;
      
      private var ids:Array;
      
      private var zooAnimalDataService:IZooAnimalDataService;
      
      public function LoadIconHelper(param1:IZooService)
      {
         super();
         this.zooService = param1;
         this.zooAnimalDataService = ServiceContainer.getService(IZooAnimalDataService) as IZooAnimalDataService;
      }
      
      public function loadIconByIds(param1:Array, param2:Array) : void
      {
         var _loc3_:* = undefined;
         var _loc4_:MovieClip = null;
         for each(_loc3_ in param2)
         {
            _loc4_ = MovieClip(_loc3_).getChildByName("a") as MovieClip;
            if(_loc4_ != null)
            {
               MovieClip(_loc3_).removeChild(_loc4_);
            }
         }
         if(param1 == null)
         {
            return;
         }
         this.index = 0;
         this.loadNum = param1.length;
         this.contains = param2;
         this.ids = param1;
         ProgressFullSprite.show();
         this.loadIconById(param1[this.index].raceId);
      }
      
      public function loadIconById(param1:int) : void
      {
         this.zooService.loadIconComplete(ZooIconType.MATURE_ANIMAL_ICON,param1,this.onLoadIcon);
      }
      
      private function onLoadIcon(param1:Sprite) : void
      {
         var _loc2_:MovieClip = MovieClip(this.contains[this.index]).getChildByName("a") as MovieClip;
         if(_loc2_ != null)
         {
            MovieClip(this.contains[this.index]).removeChild(_loc2_);
         }
         MovieClip(this.contains[this.index]).addChildAt(param1,1);
         TextField(this.contains[this.index].txtQuantity).visible = true;
         param1.width = 53;
         param1.height = 53;
         param1.name = "a";
         TextField(this.contains[this.index].txtQuantity).text = String(this.ids[this.index].num);
         MovieClip(this.contains[this.index]).aName = Animal(this.zooAnimalDataService.getMaterialById(this.ids[this.index].raceId)).matureName;
         MovieClip(this.contains[this.index]).raceId = this.ids[this.index].raceId;
         MovieClip(this.contains[this.index]).num = this.ids[this.index].num;
         MovieClip(this.contains[this.index]).obj = this.ids[this.index];
         --this.loadNum;
         ++this.index;
         if(this.index > 8 || this.loadNum <= 0)
         {
            ProgressFullSprite.close();
         }
         else
         {
            this.loadIconById(this.ids[this.index].raceId);
         }
      }
   }
}

