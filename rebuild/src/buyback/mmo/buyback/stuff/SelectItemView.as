package mmo.buyback.stuff
{
   import flash.display.DisplayObject;
   import flash.display.Sprite;
   import mmo.buyback.stuff.datasource.IDataSource;
   import mmo.common.DisplayUtil;
   import mmo.common.viewloader.ViewContainer;
   import mmo.interfaces.material.MaterialTypes;
   import mmo.interfaces.material.UserMaterial;
   
   public class SelectItemView extends Sprite
   {
      
      private var userItem:UserMaterial;
      
      private var dataSource:IDataSource;
      
      private var view:ViewContainer;
      
      public function SelectItemView()
      {
         super();
         this.mouseChildren = false;
      }
      
      public function setUserItem(param1:UserMaterial, param2:IDataSource) : void
      {
         this.clearItem();
         this.userItem = param1;
         this.dataSource = param2;
         if(this.userItem != null)
         {
            this.showItem();
         }
      }
      
      public function getUserItem() : UserMaterial
      {
         return this.userItem;
      }
      
      private function showItem() : void
      {
         this.view = ViewContainer.creatWaitingView(this.width - 10,this.height - 10);
         this.view.x = 5;
         this.view.y = 5;
         this.addChild(this.view);
         this.dataSource.getView(this.userItem,this.onGetView,this);
      }
      
      private function onGetView(param1:DisplayObject, param2:int, param3:int) : void
      {
         if(this.userItem == null || param2 != this.userItem.materialType || param3 != this.userItem.materialId)
         {
            return;
         }
         this.view.setView(param1,this.userItem.materialType != MaterialTypes.CLOTHES);
      }
      
      private function clearItem() : void
      {
         if(this.userItem == null)
         {
            return;
         }
         if(this.view != null)
         {
            DisplayUtil.stopAndRemove(this.view);
         }
         this.view = null;
         this.userItem = null;
         this.dataSource = null;
      }
   }
}

