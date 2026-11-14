package mmo.buyback.stuff.datasource.clothes
{
   import flash.display.DisplayObject;
   import mmo.buyback.stuff.datasource.IDataSource;
   import mmo.buyback.stuff.datasource.SubTypeInfo;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.avatar.SkinPosInfo;
   import mmo.interfaces.material.MaterialServiceEvent;
   import mmo.interfaces.material.UserMaterial;
   import mmo.interfaces.material.clothes.Clothes;
   import mmo.interfaces.material.clothes.ClothesParts;
   import mmo.interfaces.material.clothes.IClothesService;
   import mmo.interfaces.material.clothes.UserClothes;
   
   public class ClothesDataSource implements IDataSource
   {
      
      private var typePositionMap:Object = {};
      
      private var _subTypes:Array = [];
      
      private var clothesService:IClothesService;
      
      public function ClothesDataSource()
      {
         super();
         this._subTypes = [new SubTypeInfo(0,"全部"),new SubTypeInfo(1,"头部"),new SubTypeInfo(2,"上身"),new SubTypeInfo(3,"颈部"),new SubTypeInfo(4,"下身"),new SubTypeInfo(5,"手部"),new SubTypeInfo(6,"脚部")];
         this.typePositionMap[0] = SkinPosInfo.FEN_LEI_QUAN_BU;
         this.typePositionMap[1] = SkinPosInfo.FEN_LEI_TOU_BU;
         this.typePositionMap[2] = SkinPosInfo.FEN_LEI_SHANG_SHEN;
         this.typePositionMap[3] = SkinPosInfo.FEN_LEI_JING_BU;
         this.typePositionMap[4] = SkinPosInfo.FEN_LEI_XIA_SHEN;
         this.typePositionMap[5] = SkinPosInfo.FEN_LEI_SHOU_BU;
         this.typePositionMap[6] = SkinPosInfo.FEN_LEI_JIAO_BU;
         this.clothesService = ServiceContainer.getService(IClothesService) as IClothesService;
      }
      
      public function get subTypes() : Array
      {
         return this._subTypes;
      }
      
      public function getItemsByType(param1:int) : Array
      {
         var _loc2_:Array = this.clothesService.getMyMaterials();
         var _loc3_:Array = this.typePositionMap[param1] as Array;
         _loc2_ = new ClothesPositionFilter(_loc3_).filter(_loc2_);
         return _loc2_.sort(this.sortClothes);
      }
      
      private function sortClothes(param1:UserClothes, param2:UserClothes) : int
      {
         var _loc3_:Clothes = param1.material as Clothes;
         var _loc4_:Clothes = param2.material as Clothes;
         return ClothesParts(_loc3_.parts[0]).clothesPos - ClothesParts(_loc4_.parts[0]).clothesPos;
      }
      
      public function getView(param1:UserMaterial, param2:Function = null, param3:* = null) : DisplayObject
      {
         var thisObj:ClothesDataSource = null;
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
               thisObj.clothesService.removeEventListener(MaterialServiceEvent.onGetView,onGetView);
            }
         };
         this.clothesService.addEventListener(MaterialServiceEvent.onGetView,onGetView);
         return this.clothesService.getView(userItem.materialId);
      }
      
      public function getTipsTitle(param1:UserMaterial) : String
      {
         return "";
      }
      
      public function getDescription(param1:UserMaterial) : String
      {
         return Clothes(param1.material).description;
      }
      
      public function dispose() : void
      {
         this.clothesService = null;
         this.typePositionMap = null;
         this._subTypes = null;
      }
   }
}

