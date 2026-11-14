package mmo.buyback.stuff.dropdownlist.item
{
   import flash.display.MovieClip;
   import flash.text.TextField;
   
   public dynamic class SpeciesItemUI extends MovieClip
   {
      
      public var hitSprite:MovieClip;
      
      public var txt:TextField;
      
      public function SpeciesItemUI()
      {
         super();
         addFrameScript(0,this.frame1);
      }
      
      internal function frame1() : *
      {
         stop();
      }
   }
}

