package mmo.buyback.stuff.datasource.furniture
{
   import flash.display.DisplayObject;
   import mmo.buyback.stuff.datasource.IDataSource;
   import mmo.buyback.stuff.datasource.SubTypeInfo;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.material.MaterialServiceEvent;
   import mmo.interfaces.material.UserMaterial;
   import mmo.interfaces.material.furniture.IFurnitureService;
   
   public class FurnitureDataSource implements IDataSource
   {
      
      private var funitureService:IFurnitureService;
      
      public function FurnitureDataSource()
      {
         super();
         this.funitureService = ServiceContainer.getService(IFurnitureService) as IFurnitureService;
      }
      
      public function get subTypes() : Array
      {
         return [new SubTypeInfo(0,"全部")];
      }
      
      public function getItemsByType(param1:int) : Array
      {
         return this.funitureService.getMyMaterials();
      }
      
      public function getView(param1:UserMaterial, param2:Function = null, param3:* = null) : DisplayObject
      {
         var thisObj:FurnitureDataSource = null;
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
               thisObj.funitureService.removeEventListener(MaterialServiceEvent.onGetView,onGetView);
            }
         };
         this.funitureService.addEventListener(MaterialServiceEvent.onGetView,onGetView);
         return this.funitureService.getView(userItem.materialId);
      }
      
      public function getTipsTitle(param1:UserMaterial) : String
      {
         return "";
      }
      
      public function getDescription(param1:UserMaterial) : String
      {
         return "";
      }
      
      public function dispose() : void
      {
         this.funitureService = null;
      }
   }
}

