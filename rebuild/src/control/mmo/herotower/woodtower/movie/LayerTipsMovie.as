package mmo.herotower.woodtower.movie
{
   import flash.display.MovieClip;
   import flash.text.TextField;
   import mmo.revival.tower.TowerArt;

   /**
    * REVIVAL. 幻木迷宫's film of each floor: its number, set as the service sets an art number (mcLayer's mcNum1 and
    * mcNum2, ArtNumberManager: gotoAndStop(digit, 10 for 0)) (TipsMovieBase).
    */
   public class LayerTipsMovie extends TipsMovieBase
   {
      public function LayerTipsMovie()
      {
         super();
         var layer:MovieClip = new MovieClip();
         layer.name = "mcLayer";
         var n1:Digit = new Digit(this);
         n1.name = "mcNum1";
         var n2:Digit = new Digit(this);
         n2.name = "mcNum2";
         layer.addChild(n1);
         layer.addChild(n2);
         addChild(layer);
         show();
      }

      public function show():void
      {
         var layer:MovieClip = getChildByName("mcLayer") as MovieClip;
         var a:Digit = layer.getChildByName("mcNum1") as Digit;
         var b:Digit = layer.getChildByName("mcNum2") as Digit;
         var n:int = (a.value > 0 ? a.value * 10 : 0) + b.value;
         words.text = "第" + n + "层";
      }
   }
}

import flash.display.MovieClip;
import mmo.herotower.woodtower.movie.LayerTipsMovie;

class Digit extends MovieClip
{
   public var value:int;
   private var owner:LayerTipsMovie;

   public function Digit(owner:LayerTipsMovie)
   {
      super();
      this.owner = owner;
   }

   override public function gotoAndStop(frame:Object, scene:String = null):void
   {
      value = int(frame) % 10;
      owner.show();
   }
}
