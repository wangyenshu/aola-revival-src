package mmo.buyback.stuff
{
   import flash.display.DisplayObject;
   import flash.display.Sprite;
   import flash.text.TextField;
   import mmo.buyback.stuff.datasource.IDataSource;
   import mmo.common.utils.tips.TipsManager;
   import mmo.common.viewloader.ViewContainer;
   import mmo.interfaces.material.MaterialTypes;
   import mmo.interfaces.material.UserMaterial;
   
   public class ItemView extends Sprite
   {
      
      public var txtQuantity:TextField;
      
      private var userItem:UserMaterial;
      
      private var dataSource:IDataSource;
      
      private var viewContianer:ViewContainer;
      
      private var view:DisplayObject;
      
      private var clsNamees:Array = [""];
      
      public function ItemView()
      {
         super();
         this.mouseChildren = false;
         TextField(this.txtQuantity).mouseEnabled = false;
         this.txtQuantity.text = "";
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
         var _loc1_:String = this.dataSource.getTipsTitle(this.userItem);
         var _loc2_:String = this.dataSource.getDescription(this.userItem);
         if(null == _loc1_ || "" == _loc1_)
         {
            _loc1_ = this.userItem.material.name;
         }
         if(null != _loc2_ && "" != _loc2_)
         {
            _loc2_ = "回收价：" + this.userItem.material.sale + "\n" + _loc2_;
         }
         else
         {
            _loc2_ = "回收价：" + this.userItem.material.sale;
         }
         TipsManager.getInstance().addComplexTips(this,_loc1_,_loc2_);
         this.viewContianer = ViewContainer.creatWaitingView(this.width - 5,this.height - 5);
         this.viewContianer.x = 5;
         this.viewContianer.y = 5;
         this.addChild(this.viewContianer);
         this.dataSource.getView(this.userItem,this.onGetView,this);
         this.txtQuantity.text = this.userItem.available.toString();
         this.addChild(this.txtQuantity);
      }
      
      private function onGetView(param1:DisplayObject, param2:int, param3:int) : void
      {
         if(this.userItem == null || param2 != this.userItem.materialType || param3 != this.userItem.materialId)
         {
            return;
         }
         this.viewContianer.setView(param1,this.userItem.materialType != MaterialTypes.CLOTHES);
      }
      
      private function clearItem() : void
      {
         if(this.userItem == null)
         {
            return;
         }
         this.txtQuantity.text = "";
         if(this.viewContianer != null)
         {
            this.viewContianer.dispose();
            this.removeChild(this.viewContianer);
            this.viewContianer = null;
         }
         this.view = null;
         this.userItem = null;
         this.dataSource = null;
         TipsManager.getInstance().removeTips(this);
      }
      
      public function dispose() : void
      {
         this.clearItem();
      }
   }
}

