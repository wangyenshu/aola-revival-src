package mmo.occupation.newOccupation.panel.zoo
{
   import flash.display.Bitmap;
   import flash.display.DisplayObject;
   import flash.display.MovieClip;
   import flash.display.SimpleButton;
   import flash.events.MouseEvent;
   import flash.text.TextField;
   import mmo.common.ProgressFullSprite;
   import mmo.common.bonus.ShowBonusHelper;
   import mmo.common.dialog.NewDialog;
   import mmo.common.eventdispatcher.CommonEvent;
   import mmo.common.eventdispatcher.CommonEventDispatcher;
   import mmo.framework.comm.OccupationClient;
   import mmo.framework.comm.SocketClient;
   import mmo.framework.comm.SocketClientEvent;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.material.MaterialTypes;
   import mmo.interfaces.zoo.IZooService;
   
   public class McDonate extends MovieClip
   {
      
      public var bonus0:TextField;
      
      public var btnAdd:SimpleButton;
      
      public var btnDec:SimpleButton;
      
      public var btnDonate0:SimpleButton;
      
      public var mcItemContainer:MovieClip;
      
      public var sMc:MovieClip;
      
      public var txtName:TextField;
      
      public var txtQuantity:TextField;
      
      private var animals:Array;
      
      private var typeIdHelper:TypeIdsHelper;
      
      private var loadHelper:LoadIconHelper;
      
      private var _mcItemContainer:MovieClip;
      
      private var containers:Array;
      
      private var selectToDonate:Object = null;
      
      private var currentRaceId:int;
      
      private var donateType:int;
      
      private var donateNum:int;
      
      public function McDonate()
      {
         super();
         this.containers = [];
         this._mcItemContainer = this.mcItemContainer as MovieClip;
         var _loc1_:int = 0;
         while(_loc1_ < 9)
         {
            this.containers.push(this._mcItemContainer.getChildByName("view" + _loc1_));
            TextField(MovieClip(this._mcItemContainer.getChildByName("view" + _loc1_)).txtQuantity).visible = false;
            MovieClip(this._mcItemContainer.getChildByName("view" + _loc1_)).gotoAndStop(1);
            this._mcItemContainer.getChildByName("view" + _loc1_).addEventListener(MouseEvent.CLICK,this.select);
            _loc1_++;
         }
         SimpleButton(this.btnDonate0).addEventListener(MouseEvent.CLICK,this.donate);
         MovieClip(this._mcItemContainer.mcPageManager).addEventListener(MouseEvent.CLICK,this.pageManager);
         SimpleButton(this.btnAdd).addEventListener(MouseEvent.CLICK,this.add);
         SimpleButton(this.btnDec).addEventListener(MouseEvent.CLICK,this.dec);
         this._mcItemContainer.getChildByName("mcSelectEffect").visible = false;
      }
      
      private function add(param1:MouseEvent) : void
      {
         if(this.selectToDonate == null)
         {
            return;
         }
         if(int(TextField(this.txtQuantity).text) + 1 < this.selectToDonate.num)
         {
            TextField(this.txtQuantity).text = String(int(TextField(this.txtQuantity).text) + 1);
         }
         else
         {
            TextField(this.txtQuantity).text = String(this.selectToDonate.num);
         }
         this.refreshText();
      }
      
      private function dec(param1:MouseEvent) : void
      {
         if(this.selectToDonate == null)
         {
            return;
         }
         if(int(TextField(this.txtQuantity).text) - 1 > 1)
         {
            TextField(this.txtQuantity).text = String(int(TextField(this.txtQuantity).text) - 1);
         }
         else
         {
            TextField(this.txtQuantity).text = "1";
         }
         this.refreshText();
      }
      
      private function pageManager(param1:MouseEvent) : void
      {
         var _loc3_:int = 0;
         var _loc2_:int = this.typeIdHelper.currentPage;
         if(param1.target.name == "btnPrev")
         {
            this.typeIdHelper.back();
         }
         else if(param1.target.name == "btnNext")
         {
            this.typeIdHelper.next();
         }
         if(_loc2_ != this.typeIdHelper.currentPage)
         {
            _loc3_ = 0;
            while(_loc3_ < 9)
            {
               TextField(MovieClip(this._mcItemContainer.getChildByName("view" + _loc3_)).txtQuantity).visible = false;
               _loc3_++;
            }
            this.loadHelper.loadIconByIds(this.typeIdHelper.getCurretnPageIds(),this.containers);
            this._mcItemContainer.getChildByName("mcSelectEffect").visible = false;
         }
         this.initText();
      }
      
      private function refreshText() : void
      {
         var _loc1_:int = int(TextField(this.txtQuantity).text);
         (getChildByName("bonus0") as TextField).text = (DonateMoneyHelper.getJinDouByRaceId(this.currentRaceId) * _loc1_).toString();
      }
      
      private function select(param1:MouseEvent) : void
      {
         var _loc2_:DisplayObject = MovieClip(param1.currentTarget).getChildByName("a");
         if(_loc2_ == null)
         {
            return;
         }
         this.selectToDonate = {};
         this.selectToDonate.raceId = MovieClip(param1.currentTarget).raceId;
         this.selectToDonate.aName = MovieClip(param1.currentTarget).aName;
         this.selectToDonate.num = MovieClip(param1.currentTarget).num;
         this.selectToDonate.txtQuantity = MovieClip(param1.currentTarget).txtQuantity;
         this.selectToDonate.obj = MovieClip(param1.currentTarget).obj;
         this.currentRaceId = this.selectToDonate.raceId;
         this._mcItemContainer.getChildByName("mcSelectEffect").visible = true;
         this._mcItemContainer.getChildByName("mcSelectEffect").x = param1.currentTarget.x;
         this._mcItemContainer.getChildByName("mcSelectEffect").y = param1.currentTarget.y;
         while(MovieClip(this.sMc).numChildren > 0)
         {
            MovieClip(this.sMc).removeChildAt(0);
         }
         var _loc3_:Bitmap = BitMapHelper.getMcCopy(MovieClip(param1.currentTarget).getChildByName("a"));
         MovieClip(this.sMc).addChild(_loc3_);
         TextField(this.txtName).text = this.selectToDonate.aName;
         TextField(this.txtQuantity).text = "1";
         this.refreshText();
      }
      
      private function donate(param1:MouseEvent) : void
      {
         if(this.selectToDonate == null)
         {
            NewDialog.showFailMessage("0个不能捐赠");
            return;
         }
         var _loc2_:int = int(this.selectToDonate.raceId);
         this.donateNum = int(TextField(this.txtQuantity).text);
         this.donateType = int(String(param1.target.name).charAt(9));
         ProgressFullSprite.show();
         SocketClient.instance.addEventListener("69_8",this.donateResult);
         SocketClient.instance.sendXtMessage("AvocationExtension","69_8",{
            "id":_loc2_,
            "changeId":0,
            "num":this.donateNum
         });
      }
      
      private function donateResult(param1:SocketClientEvent) : void
      {
         var _loc2_:int = 0;
         ProgressFullSprite.close();
         SocketClient.instance.removeEventListener(OccupationClient.cmdDonateAnimal,this.donateResult);
         if(param1.params.suc == 1)
         {
            CommonEventDispatcher.instance.dispatchEvent(new CommonEvent("AolaMasterXuanshangTask",{"evt":"dongwuyuan"}));
            this.selectToDonate.num -= int(TextField(this.txtQuantity).text);
            this.selectToDonate.obj.num -= int(TextField(this.txtQuantity).text);
            TextField(this.selectToDonate.txtQuantity).text = this.selectToDonate.num;
            // REBUILT: the 2013 bonus panels know no 晶豆 (the later MaterialTypes.JING_DOU): a notice, as the
            // revival's 晶豆 elsewhere (starcoin Beans.got).
            NewDialog.showSucceedMessage("获得了" + param1.params.score + "晶豆！");
            if(this.selectToDonate.num == 0)
            {
               this._mcItemContainer.getChildByName("mcSelectEffect").visible = false;
               this.selectToDonate = null;
               TextField(this.txtQuantity).text = "0";
               MovieClip(this.sMc).removeChildAt(0);
               TextField(this.txtName).text = "";
            }
            else
            {
               TextField(this.txtQuantity).text = "1";
            }
            this.refreshText();
            this.filter();
            this.typeIdHelper.resetCurrentPage();
            this.initText();
            _loc2_ = 0;
            while(_loc2_ < 9)
            {
               TextField(MovieClip(this._mcItemContainer.getChildByName("view" + _loc2_)).txtQuantity).visible = false;
               _loc2_++;
            }
            this.loadHelper.loadIconByIds(this.typeIdHelper.getCurretnPageIds(),this.containers);
         }
         else if(param1.params.suc == -1)
         {
            NewDialog.showMessage("每天最多只能捐献三只动物哦!");
         }
         else if(param1.params.suc == -2)
         {
            NewDialog.showFailMessage("你的晶豆达到每日上限了，不能再出售动物了哦！");
         }
      }
      
      public function setAnimals(param1:Array) : void
      {
         var animals:Array = param1;
         this.animals = animals;
         this.filter();
         this.typeIdHelper = new TypeIdsHelper(this.animals,9);
         this.initText();
         ServiceContainer.instance.tryGetService(IZooService,function(param1:IZooService, param2:Object = null):void
         {
            loadHelper = new LoadIconHelper(param1);
            loadHelper.loadIconByIds(typeIdHelper.getCurretnPageIds(),containers);
         });
      }
      
      public function filter() : void
      {
         var _loc1_:int = 0;
         while(_loc1_ < this.animals.length)
         {
            if(this.animals[_loc1_].num == 0)
            {
               this.animals.splice(_loc1_,1);
            }
            _loc1_++;
         }
      }
      
      public function initMc() : void
      {
      }
      
      private function initText() : void
      {
         TextField(this._mcItemContainer.mcPageManager.txtPageInfo).text = this.typeIdHelper.currentPage + "/" + this.typeIdHelper.totalPage;
      }
   }
}

