package mmo.buyback.stuff
{
   import flash.display.DisplayObject;
   import flash.display.MovieClip;
   import flash.display.SimpleButton;
   import flash.display.Sprite;
   import flash.events.Event;
   import flash.events.MouseEvent;
   import flash.text.TextField;
   import mmo.buyback.stuff.datasource.DataSourceFactory;
   import mmo.buyback.stuff.datasource.DataSourceFilter;
   import mmo.buyback.stuff.datasource.DataSourceTypes;
   import mmo.buyback.stuff.datasource.IDataSource;
   import mmo.buyback.stuff.datasource.SubTypeInfo;
   import mmo.buyback.stuff.dropdownlist.DropDownList;
   import mmo.buyback.stuff.dropdownlist.DropDownListEvent;
   import mmo.buyback.stuff.dropdownlist.item.DropDownListItem;
   import mmo.buyback.stuff.dropdownlist.item.DropDownListSplitItem;
   import mmo.buyback.stuff.pagemanager.PageManager;
   import mmo.buyback.stuff.pagemanager.PageManagerBase;
   import mmo.buyback.stuff.tabbar.TabBar;
   import mmo.common.ModalDialog;
   import mmo.common.ModalDialogEvent;
   import mmo.common.ProgressFullSprite;
   import mmo.common.dialog.DialogBase;
   import mmo.common.dialog.NewDialog;
   import mmo.common.pagebuttonchecker.PageButtonChecker;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.framework.comm.SocketClient;
   import mmo.framework.comm.SocketClientEvent;
   import mmo.framework.comm.material.MaterialClient;
   import mmo.interfaces.IDispose;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.material.MaterialTypes;
   import mmo.interfaces.material.UserMaterial;
   import mmo.interfaces.userstate.IUserStateService;
   
   /**
    * LATER buyback/stuffbuyback (2021; the 2013 module is lost, its panel the same as the
    * 2010 one: 兜兜回收器, 材料 / 服装 / 家具, 全部, the picture turning in the 回收器, 数量,
    * 晶币, 回收 and 取消), on the 2013 libraries: its 特性 tab (特性卡, later) taken off; the
    * era MaterialClient.buyBack (61_2 {result (1, -1 not bought back, -2 not that many), score}).
    */
   public class StuffBuyBackPanel extends DialogBase implements IDispose
   {
      
      private static const PageSize:int = 9;
      
      public var btnAdd:SimpleButton;
      
      public var btnCancel:SimpleButton;
      
      public var btnClose:SimpleButton;
      
      public var btnDec:SimpleButton;
      
      public var btnOK:SimpleButton;
      
      public var mcItemContainer:MovieClip;
      
      public var mcPageManager:PageManager;
      
      public var mcTabBar:TabBar;
      
      public var selectViewContainer:SelectItemView;
      
      public var subMenuHolder:MovieClip;
      
      public var txtMoney:TextField;
      
      public var txtName:TextField;
      
      public var txtQuantity:TextField;
      
      private var itemContainer:Sprite;
      
      private var selectEffect:DisplayObject;
      
      private var tabBar:TabBar;
      
      private var pageManager:PageManagerBase;
      
      private var dataSource:IDataSource;
      
      private var items:Array;
      
      private var listSubType:DropDownList;
      
      private var views:Array = [];
      
      private var quantity:int;
      
      private var currentItem:UserMaterial;
      
      private var dataSourceFilter:DataSourceFilter = new DataSourceFilter();
      
      public function StuffBuyBackPanel()
      {
         super();
         this.removeChild(this.subMenuHolder);
         this.initViews();
         this.init();
         this.changeQuantity(0);
      }
      
      private function initViews() : void
      {
         var _loc2_:ItemView = null;
         this.itemContainer = Sprite(this.mcItemContainer);
         this.selectEffect = this.itemContainer.getChildByName("mcSelectEffect");
         this.itemContainer.removeChild(this.selectEffect);
         var _loc1_:int = 0;
         while(_loc1_ < PageSize)
         {
            _loc2_ = this.itemContainer.getChildByName("view" + _loc1_) as ItemView;
            _loc2_.addEventListener(MouseEvent.CLICK,this.onClickView);
            this.views.push(_loc2_);
            _loc1_++;
         }
      }
      
      private function init() : void
      {
         this.tabBar = TabBar(this.mcTabBar);
         this.tabBar.addEventListener(TabBar.onSelectChanged,this.onSelectTabBar);
         this.tabBar.selectType = DataSourceTypes.Stuff;
         TextField(this.txtQuantity).restrict = "0-9";
         TextField(this.txtQuantity).addEventListener(Event.CHANGE,this.onQuantityChange);
         SimpleButton(this.btnAdd).addEventListener(MouseEvent.CLICK,this.onClickAdd);
         SimpleButton(this.btnDec).addEventListener(MouseEvent.CLICK,this.onClickDec);
      }
      
      private function onSelectTabBar(param1:Event) : void
      {
         this.dataSource = DataSourceFactory.getDataSource(this.tabBar.selectType);
         this.initSubTypes();
         var _loc2_:SubTypeInfo = this.dataSource.subTypes[0];
         this.items = this.dataSource.getItemsByType(_loc2_.type);
         this.items = this.dataSourceFilter.filter(this.items);
         if(this.pageManager == null)
         {
            this.pageManager = PageManagerBase(this.mcPageManager);
            this.pageManager.pageSize = PageSize;
            this.pageManager.addEventListener(PageManagerBase.onPageChanged,this.onPageChanged);
         }
         this.pageManager.recordCount = this.items.length;
         this.pageManager.reset();
         this.clearSelectItem();
      }
      
      private function initSubTypes() : void
      {
         var _loc3_:SubTypeInfo = null;
         if(this.listSubType != null)
         {
            this.listSubType.dispose();
            this.removeChild(this.listSubType);
         }
         this.listSubType = new DropDownList();
         this.listSubType.addEventListener(DropDownListEvent.SELECT_CHANGED,this.onSubTypesChange);
         this.listSubType.x = this.subMenuHolder.x;
         this.listSubType.y = this.subMenuHolder.y;
         this.addChild(this.listSubType);
         var _loc1_:Array = this.dataSource.subTypes;
         var _loc2_:int = 0;
         while(_loc2_ < _loc1_.length)
         {
            _loc3_ = _loc1_[_loc2_];
            this.listSubType.addSubButton(new DropDownListItem(_loc3_.description,_loc3_));
            if(_loc2_ != _loc1_.length - 1)
            {
               this.listSubType.addSubButton(new DropDownListSplitItem());
            }
            _loc2_++;
         }
         this.listSubType.setText(this.dataSource.subTypes[0].description);
      }
      
      private function onSubTypesChange(param1:DropDownListEvent) : void
      {
         var _loc2_:SubTypeInfo = param1.params.data as SubTypeInfo;
         this.items = this.dataSource.getItemsByType(_loc2_.type);
         this.items = this.dataSourceFilter.filter(this.items);
         this.pageManager.recordCount = this.items.length;
         this.pageManager.reset();
      }
      
      private function onPageChanged(param1:Event) : void
      {
         this.showItems();
      }
      
      private function showItems() : void
      {
         var _loc3_:ItemView = null;
         var _loc4_:int = 0;
         var _loc5_:UserMaterial = null;
         this.pageManager.recordCount = this.items.length;
         if(this.pageManager.pageIndex >= this.pageManager.pageCount)
         {
            this.pageManager.pageIndex = this.pageManager.pageCount - 1;
            return;
         }
         if(this.selectEffect.parent != null)
         {
            this.itemContainer.removeChild(this.selectEffect);
         }
         var _loc1_:int = this.pageManager.pageIndex * this.pageManager.pageSize;
         var _loc2_:int = 0;
         while(_loc2_ < PageSize)
         {
            _loc3_ = this.views[_loc2_] as ItemView;
            _loc4_ = _loc1_ + _loc2_;
            _loc5_ = null;
            if(_loc4_ < this.items.length)
            {
               _loc5_ = this.items[_loc4_];
            }
            _loc3_.setUserItem(_loc5_,this.dataSource);
            if(this.currentItem != null && _loc5_ == this.currentItem)
            {
               this.itemContainer.addChild(this.selectEffect);
               this.selectEffect.x = _loc3_.x;
               this.selectEffect.y = _loc3_.y;
            }
            _loc2_++;
         }
      }
      
      override protected function clickOK(param1:MouseEvent) : void
      {
         if(this.currentItem == null)
         {
            NewDialog.showMessage("你还没有选择要回收的物品哦。");
            return;
         }
         this.setEvent(false);
         this.quantity = int(TextField(this.txtQuantity).text);
         if(this.quantity > this.currentItem.quantity)
         {
            this.quantity = this.currentItem.quantity;
            TextField(this.txtQuantity).text = this.quantity.toString();
         }
         var _loc2_:ModalDialog = NewDialog.getCofirmDialog("你确定要回收吗？",null,null,NewDialog.getSucceedIcon());
         _loc2_.addEventListener(ModalDialogEvent.OK,this.onCofirmSale);
         _loc2_.addEventListener(ModalDialogEvent.CANCEL,this.onConfirmCancel);
         _loc2_.show();
      }
      
      private function onConfirmCancel(param1:ModalDialogEvent) : void
      {
         this.setEvent(true);
      }
      
      private function onCofirmSale(param1:ModalDialogEvent) : void
      {
         var _loc2_:int = int(this.currentItem.materialType);
         this.commonBuyback(_loc2_,this.currentItem.materialId,this.quantity);
      }
      
      private function commonBuyback(param1:int, param2:int, param3:int) : void
      {
         ProgressFullSprite.show();
         SocketClient.instance.addEventListener(MaterialClient.cmdBuyBackMaterial,this.onBuyBack);
         MaterialClient.getInstance().buyBack(param1,this.currentItem.materialId,param3);
      }
      
      private function onBuyBack(param1:SocketClientEvent) : void
      {
         this.setEvent(true);
         ProgressFullSprite.close();
         SocketClient.instance.removeEventListener(MaterialClient.cmdBuyBackMaterial,this.onBuyBack);
         var _loc2_:int = int(param1.params.result);
         if(_loc2_ == 102)
         {
            NewDialog.showFailMessage("我今天已经撑爆肚子啦！你明天再来吧。");
            return;
         }
         if(_loc2_ != 1)
         {
            // RECONSTRUCTED: the era server's other answers.
            NewDialog.showFailMessage(_loc2_ == -2 ? "你没有那么多" + this.currentItem.material.name + "了。" : "兜兜不回收这样东西哦。");
            return;
         }
         // The 晶币 the server paid (never more than the shop's price).
         NewDialog.showSucceedMessage("回收了" + this.quantity.toString() + "件 " + this.currentItem.material.name + "，给你" + int(param1.params.score) + "晶币");
         this.items = this.dataSourceFilter.filter(this.items);
         this.showItems();
         this.quantityRefresh();
      }
      
      private function quantityRefresh() : void
      {
         if(this.quantity == this.currentItem.available || this.currentItem.available == 0)
         {
            this.clearSelectItem();
         }
         else if(this.tabBar.selectType == DataSourceTypes.Stuff)
         {
            this.changeQuantity(this.currentItem.available);
         }
         else
         {
            this.changeQuantity(1);
         }
      }
      
      private function onClickView(param1:MouseEvent) : void
      {
         var _loc2_:ItemView = param1.target as ItemView;
         this.currentItem = _loc2_.getUserItem();
         if(this.currentItem == null)
         {
            this.clearSelectItem();
            if(this.selectEffect.parent != null)
            {
               this.itemContainer.removeChild(this.selectEffect);
            }
         }
         else
         {
            this.showSelectItem();
            this.itemContainer.addChild(this.selectEffect);
            this.selectEffect.x = _loc2_.x;
            this.selectEffect.y = _loc2_.y;
         }
      }
      
      private function clearSelectItem() : void
      {
         this.txtName.text = "";
         this.txtQuantity.text = "";
         this.txtMoney.text = "";
         var _loc1_:SelectItemView = this.selectViewContainer as SelectItemView;
         _loc1_.setUserItem(null,this.dataSource);
         this.currentItem = null;
         this.changeQuantity(0);
      }
      
      private function showSelectItem() : void
      {
         this.txtName.text = this.currentItem.material.name;
         if(this.tabBar.selectType == DataSourceTypes.Stuff)
         {
            this.changeQuantity(this.currentItem.available);
         }
         else
         {
            this.changeQuantity(1);
         }
         var _loc1_:SelectItemView = this.selectViewContainer as SelectItemView;
         _loc1_.setUserItem(this.currentItem,this.dataSource);
      }
      
      private function onQuantityChange(param1:Event) : void
      {
         var _loc2_:int = int(TextField(this.txtQuantity).text);
         this.changeQuantity(_loc2_);
      }
      
      private function onClickAdd(param1:MouseEvent) : void
      {
         var _loc2_:int = int(TextField(this.txtQuantity).text);
         this.changeQuantity(_loc2_ + 1);
      }
      
      private function onClickDec(param1:MouseEvent) : void
      {
         var _loc2_:int = int(TextField(this.txtQuantity).text);
         this.changeQuantity(_loc2_ - 1);
      }
      
      private function changeQuantity(param1:int) : void
      {
         if(this.currentItem == null)
         {
            TextField(this.txtQuantity).text = "0";
            this.quantity = 0;
            PageButtonChecker.checkBtnState(this.quantity,0,0,this.btnDec,this.btnAdd);
            return;
         }
         if(param1 < 1)
         {
            this.quantity = 1;
         }
         else if(param1 > this.currentItem.available)
         {
            this.quantity = this.currentItem.available;
         }
         else
         {
            this.quantity = param1;
         }
         TextField(this.txtQuantity).text = this.quantity.toString();
         TextField(this.txtMoney).text = (this.currentItem.material.sale * this.quantity).toString();
         PageButtonChecker.checkBtnState(this.quantity,1,this.currentItem.available,this.btnDec,this.btnAdd);
      }
      
      override protected function clickCancel(param1:MouseEvent) : void
      {
         ModalDialogManager.getInstance().removeModalDialog(this);
      }
      
      public function dispose() : void
      {
         var _loc1_:ItemView = null;
         var _loc2_:IUserStateService = null;
         this.setEvent(false);
         for each(_loc1_ in this.views)
         {
            _loc1_.removeEventListener(MouseEvent.CLICK,this.onClickView);
            _loc1_.dispose();
         }
         this.views = null;
         this.itemContainer = null;
         this.tabBar.removeEventListener(TabBar.onSelectChanged,this.onSelectTabBar);
         this.tabBar = null;
         this.pageManager.removeEventListener(PageManagerBase.onPageChanged,this.onPageChanged);
         this.pageManager = null;
         TextField(this.txtQuantity).removeEventListener(Event.CHANGE,this.onQuantityChange);
         SimpleButton(this.btnAdd).removeEventListener(MouseEvent.CLICK,this.onClickAdd);
         SimpleButton(this.btnDec).removeEventListener(MouseEvent.CLICK,this.onClickDec);
         _loc2_ = ServiceContainer.getService(IUserStateService) as IUserStateService;
         _loc2_.clearMyState();
      }
   }
}

