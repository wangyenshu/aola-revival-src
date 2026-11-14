package mmo.buyback.stuff.datasource.stuff
{
   import flash.display.DisplayObject;
   import mmo.buyback.stuff.datasource.IDataSource;
   import mmo.buyback.stuff.datasource.SubTypeInfo;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.material.MaterialServiceEvent;
   import mmo.interfaces.material.MaterialTypes;
   import mmo.interfaces.material.UserMaterial;
   import mmo.interfaces.material.item.IItemService;
   import mmo.interfaces.material.item.Item;
   import mmo.interfaces.material.item.ItemTypes;
   import mmo.interfaces.shoot.IShootService;
   
   public class StuffDataSource implements IDataSource
   {
      
      private var itemService:IItemService;
      
      private var shootService:IShootService;
      
      public function StuffDataSource()
      {
         super();
         this.itemService = ServiceContainer.getService(IItemService) as IItemService;
         this.shootService = ServiceContainer.getService(IShootService) as IShootService;
      }
      
      public function get subTypes() : Array
      {
         return [new SubTypeInfo(0,"全部")];
      }
      
      public function getItemsByType(param1:int) : Array
      {
         var _loc2_:Array = this.itemService.getMyItemsByType(ItemTypes.COLLET);
         _loc2_ = _loc2_.concat(this.itemService.getMyItemsByType(ItemTypes.MONEY));
         var _loc3_:Array = this.shootService.getMyMaterials();
         return _loc2_.concat(_loc3_);
      }
      
      public function getView(param1:UserMaterial, param2:Function = null, param3:* = null) : DisplayObject
      {
         var thisObj:StuffDataSource = null;
         var userItem:UserMaterial = param1;
         var callback:Function = param2;
         var thisObject:* = param3;
         thisObj = this;
         var onGetView:Function = function onGetView(param1:MaterialServiceEvent):void
         {
            if(param1.params.id == userItem.materialId)
            {
               if(callback != null)
               {
                  callback.apply(thisObject,[param1.params.view,userItem.materialType,userItem.materialId]);
               }
               if(userItem.materialType == MaterialTypes.SHOOT_CARD)
               {
                  thisObj.shootService.removeEventListener(MaterialServiceEvent.onGetView,onGetView);
               }
               else
               {
                  thisObj.itemService.removeEventListener(MaterialServiceEvent.onGetView,onGetView);
               }
            }
         };
         if(userItem.materialType == MaterialTypes.SHOOT_CARD)
         {
            this.shootService.addEventListener(MaterialServiceEvent.onGetView,onGetView);
            return this.shootService.getView(userItem.materialId);
         }
         this.itemService.addEventListener(MaterialServiceEvent.onGetView,onGetView);
         return this.itemService.getView(userItem.materialId);
      }
      
      public function getTipsTitle(param1:UserMaterial) : String
      {
         return "";
      }
      
      public function getDescription(param1:UserMaterial) : String
      {
         if(param1.materialType == MaterialTypes.SHOOT_CARD)
         {
            return "";
         }
         return Item(param1.material).description;
      }
      
      public function dispose() : void
      {
         this.itemService = null;
      }
   }
}

