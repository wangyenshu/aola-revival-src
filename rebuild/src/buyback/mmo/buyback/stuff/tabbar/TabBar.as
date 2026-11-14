package mmo.buyback.stuff.tabbar
{
   import flash.display.MovieClip;
   import flash.display.Sprite;
   import flash.events.Event;
   import mmo.buyback.stuff.datasource.DataSourceTypes;
   import mmo.interfaces.IDispose;
   
   /**
    * LATER buyback/stuffbuyback (2021): the tabs 材料, 服装, 家具 (as the 2010 panel; the later
    * 特性 tab, btn3, taken off), on the 2013 libraries (an Object for its HashMap).
    */
   public class TabBar extends Sprite implements IDispose
   {
      
      public static const onSelectChanged:String = "onSelectChanged";
      
      public var btn0:Stuff;
      
      public var btn1:Clothes;
      
      public var btn2:Furniture;
      /** The later 特性 tab, taken off. */
      public var btn3:MovieClip;
      
      
      private var buttons:Array = [];
      
      private var typeButtonMap:Object = {};
      
      private var _selectType:int;
      
      public function TabBar()
      {
         var _loc2_:int = 0;
         var _loc3_:TabButton = null;
         super();
         if (this.btn3 != null && this.btn3.parent == this) this.removeChild(this.btn3);
         var _loc1_:Array = DataSourceTypes.getTypes();
         for each(_loc2_ in _loc1_)
         {
            _loc3_ = this.getChildByName("btn" + _loc2_) as TabButton;
            this.buttons.push(_loc3_);
            this.typeButtonMap[_loc2_] = _loc3_;
            _loc3_.addEventListener(TabButton.onSelected,this.onSelectedTable);
         }
      }
      
      private function onSelectedTable(param1:Event) : void
      {
         var _loc3_:TabButton = null;
         var _loc2_:TabButton = param1.target as TabButton;
         for each(_loc3_ in this.buttons)
         {
            if(_loc3_.selected && _loc3_ != _loc2_)
            {
               _loc3_.selected = false;
            }
         }
         this._selectType = new int(_loc2_.name.replace("btn",""));
         this.dispatchEvent(new Event(onSelectChanged));
      }
      
      public function get selectType() : int
      {
         return this._selectType;
      }
      
      public function set selectType(param1:int) : void
      {
         var _loc2_:TabButton = this.typeButtonMap[param1] as TabButton;
         _loc2_.selected = true;
      }
      
      public function dispose() : void
      {
         var _loc1_:TabButton = null;
         for each(_loc1_ in this.buttons)
         {
            _loc1_.removeEventListener(TabButton.onSelected,this.onSelectedTable);
            _loc1_.dispose();
         }
         this.buttons = null;
         this.typeButtonMap = null;
      }
   }
}

